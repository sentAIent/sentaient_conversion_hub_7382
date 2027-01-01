import {
  americanToImpliedProb,
  computeQuarterKellyUnits,
  normalCdf,
} from './modelGovernanceEngine';
import type {
  FormulatedBetPrediction,
  MultiFormatFantasyProjection,
  PlayerProjectedStatLine,
  PropMarket,
  WeekGameSchedule,
} from './nflSlateLedgerEngine';
import {
  type SnapshotScorecard,
  type AnalysisVariantSnapshot,
  getDefensiveSystemProfile,
} from './adminComparisonLedgerEngine';

export interface StructuralFixRecord {
  holeId: string;
  number: number;
  title: string;
  week14Evidence: string;
  oldBehavior: string;
  v3Fix: string;
  affectedMarkets: string;
}

export interface Week15GameComparisonRow {
  gameId: string;
  matchupLabel: string;
  slot: WeekGameSchedule['slot'];
  kickoffLabel: string;
  weatherSummary: string;
  vegasSpreadHome: number;
  vegasTotal: number;
  homeMoneyline: number;
  awayMoneyline: number;
  v1FairSpreadHome: number;
  v2FairSpreadHome: number;
  v3FairSpreadHome: number;
  v1FairTotal: number;
  v2FairTotal: number;
  v3FairTotal: number;
  v1SpreadPick: string;
  v2SpreadPick: string;
  v3SpreadPick: string;
  v3SpreadKelly: number;
  v1TotalPick: string;
  v2TotalPick: string;
  v3TotalPick: string;
  v3TotalKelly: number;
  v3MlPick: string;
  v3MlKelly: number;
  v1TotalGameKelly: number;
  v2TotalGameKelly: number;
  v3TotalGameKelly: number;
  v3AdjustmentSummary: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'FINAL';
  actualAwayScore?: number;
  actualHomeScore?: number;
}

export interface Week15PlayerComparisonRow {
  gameId: string;
  matchupLabel: string;
  slot: WeekGameSchedule['slot'];
  playerName: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  team: string;
  opponent: string;
  injuryStatus: 'ACTIVE' | 'PROBABLE' | 'QUESTIONABLE';
  propMarket: PropMarket;
  bookLine: number;
  v1PropMean: number;
  v1PropPick: string;
  v1PropKelly: number;
  v2PropMean: number;
  v2PropPick: string;
  v2PropKelly: number;
  v3PropMedian: number;
  v3PropPick: string;
  v3PropEdgePct: number;
  v3PropKelly: number;
  v1PprProj: number;
  v2PprProj: number;
  v3PprProj: number;
  halfPprProj: number;
  stdProj: number;
  tepProj: number;
  sixPtPassTdProj: number;
  dkSalary: number;
  fdSalary: number;
  v3DeltaFromV1Ppr: number;
  v3AdjustmentTags: string[];
  actualPropValue: number | null;
  actualPpr: number | null;
}

export interface PublicWeek15GameRow {
  gameId: string;
  matchupLabel: string;
  slot: WeekGameSchedule['slot'];
  kickoffLabel: string;
  weatherSummary: string;
  vegasSpreadHome: number;
  vegasTotal: number;
  homeMoneyline: number;
  awayMoneyline: number;
  fairSpreadHome: number;
  fairTotal: number;
  spreadPick: string;
  spreadKelly: number;
  totalPick: string;
  totalKelly: number;
  mlPick: string;
  mlKelly: number;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'FINAL';
  actualAwayScore?: number;
  actualHomeScore?: number;
}

export interface PublicWeek15PlayerRow {
  gameId: string;
  matchupLabel: string;
  slot: WeekGameSchedule['slot'];
  playerName: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  team: string;
  opponent: string;
  injuryStatus: 'ACTIVE' | 'PROBABLE' | 'QUESTIONABLE';
  propMarket: PropMarket;
  bookLine: number;
  projectedProp: number;
  propPick: string;
  propEdgePct: number;
  propKelly: number;
  pprProj: number;
  halfPprProj: number;
  stdProj: number;
  tepProj: number;
  sixPtPassTdProj: number;
  dkSalary: number;
  fdSalary: number;
  actualPropValue: number | null;
  actualPpr: number | null;
}

export interface PublicWeek15Slate {
  season: number;
  week: number;
  generatedAtIso: string;
  summary: {
    totalGames: number;
    activePlaysCount: number;
    totalPlayers: number;
  };
  games: PublicWeek15GameRow[];
  players: PublicWeek15PlayerRow[];
}

export interface Week15ModelSummaryMetrics {
  modelKey: 'v1' | 'v2' | 'v3';
  versionLabel: string;
  totalBets: number;
  qualifyingBets: number;
  passCount: number;
  totalKellyRisked: number;
  propOversCount: number;
  propUndersCount: number;
  propPassCount: number;
  meanFantasyPpr: number;
  scorecard: SnapshotScorecard;
}

export interface Week15MultiModelState {
  season: number;
  week: number;
  generatedAtIso: string;
  structuralFixes: StructuralFixRecord[];
  models: {
    v1: AnalysisVariantSnapshot;
    v2: AnalysisVariantSnapshot;
    v3: AnalysisVariantSnapshot;
  };
  summaryByModel: {
    v1: Week15ModelSummaryMetrics;
    v2: Week15ModelSummaryMetrics;
    v3: Week15ModelSummaryMetrics;
  };
  gameComparisons: Week15GameComparisonRow[];
  playerComparisons: Week15PlayerComparisonRow[];
}

export const V3_STRUCTURAL_FIXES_CATALOG: StructuralFixRecord[] = [
  {
    holeId: 'FIX_1_PROP_MEDIAN_SHRINKAGE',
    number: 1,
    title: 'Skewed Prop Mean-to-Median Conversion + 40% Market-Prior Shrinkage',
    week14Evidence:
      'V1 picked 40/42 Overs (13-27, -47.87u) and V2 picked 37/42 Overs (13-24), while V2 Unders went 4-1 (80.0%).',
    oldBehavior:
      'Compared unconstrained arithmetic mean projections directly against sportsbook median lines with 0–35% shrinkage.',
    v3Fix:
      'Converts prop means to right-skewed medians (0.905x WR/TE, 0.915x RB, 0.97x QB pass) and shrinks 40% toward book lines.',
    affectedMarkets: 'All 48 Week 15 Player Props',
  },
  {
    holeId: 'FIX_2_EDGE_DEADZONE_FILTER',
    number: 2,
    title: 'Strict Minimum Edge Deadzone & Longshot Road-Dog ML Gate',
    week14Evidence:
      'V1 risked 193.15u betting razor-thin 0.2%–1.5% edges & longshot MLs (-58.70u final Week 14).',
    oldBehavior:
      'Bet every market with edge > 0% regardless of vigorish noise or tail dispersion.',
    v3Fix:
      'Requires >=1.5% Spread edge, >=1.8% Total edge, >=2.5% ML edge (>=4.5% if +220 or longer), >=3.0% Prop Over, >=2.0% Prop Under; sub-threshold plays get 0u PASS.',
    affectedMarkets: 'Game Spreads, Totals, Moneylines & Player Props',
  },
  {
    holeId: 'FIX_3_DEVIGGED_ML_ANCHORING',
    number: 3,
    title: 'De-Vigged Market Implied Probability + Heavy-Spread Fair Blending',
    week14Evidence:
      'Moneylines went 6-8 (-8.79u V1) because raw Normal CDF tails inflated phantom probabilities on +500 / +720 dogs.',
    oldBehavior:
      'Evaluated raw American odds with vig intact and used single-Gaussian tail prob on 10+ pt spreads.',
    v3Fix:
      'Computes multiplicative de-vigged fair market prob and blends 55% market / 45% model whenever |spread| >= 7.0.',
    affectedMarkets: 'Moneylines (especially SF@LAC, SEA@PHI, MIA@GB, NE@KC)',
  },
  {
    holeId: 'FIX_4_EMPIRICAL_GAME_STD',
    number: 4,
    title: 'Empirical Game Residual Standard Deviations (Spread 13.6 / Total 13.8)',
    week14Evidence:
      'Week 14 totals produced 19 (MIN@NE), 27 (IND@PHI), 77 (BUF@GB), and 87 (NO@CAR), blowing past compressed 9.8 stdDev.',
    oldBehavior:
      'Assumed 9.8 pt Game Total stdDev and 12.8 pt Spread stdDev, causing extreme overconfidence (Brier 0.2996).',
    v3Fix:
      'Widens game residual stdDev to empirical NFL 13.6 (Spread) and 13.8 (Total), preventing over-betting totals.',
    affectedMarkets: 'Game Spreads & Game Totals',
  },
  {
    holeId: 'FIX_5_FANTASY_TD_CONSERVATION',
    number: 5,
    title: 'Team-Implied-Points Fantasy TD Conservation (-10% Upward Bias Removal)',
    week14Evidence:
      'Excluding 2 DNPs, active Week 14 fantasy projections carried +2.44 PPR systemic upward bias (MAE 8.64 PPR).',
    oldBehavior:
      'Projected independent player TD sums exceeding realistic Vegas team-implied scoring totals.',
    v3Fix:
      'Applies 0.90 TD conservation scaler and team-implied-points anchor across all 48 fantasy skill players.',
    affectedMarkets: 'PPR / Half-PPR / Std / TEP / 6pt-PassTD Projections',
  },
  {
    holeId: 'FIX_6_GAME_SCRIPT_COUPLING',
    number: 6,
    title: 'Game-Script Coupling (Underdog RB Drag & Big-Favorite QB Clock-Bleed)',
    week14Evidence:
      'Trailing RBs (Bijan 32 yds, Henry 26 yds, Jeanty 54 yds, Kamara 5 yds) went 1-5 on Overs; blowing-out QBs (Darnold 234) slowed in Q4.',
    oldBehavior:
      'Modeled RB rush attempts and QB dropbacks independently of point spread game script.',
    v3Fix:
      'Applies -0.9%/pt rush drag on >=3.5 pt underdog RBs (+0.25 rec) and -1.2%/pt 4Q pass drag on >=7.0 pt favorite QBs.',
    affectedMarkets: 'Rushing Yards, Passing Yards & Receiving Yards',
  },
  {
    holeId: 'FIX_7_WEATHER_WIND_TOTAL_DRAG',
    number: 7,
    title: 'Cold Wind & Rain/Snow Passing Efficiency Drag',
    week14Evidence:
      'MNF PIT@JAX steady rain suppressed passing yards to 175 (Lawrence) & 10 (BTJ); cold-wind Sunday games compressed explosives.',
    oldBehavior:
      'Applied shallow visual wind adjustments that left outdoor December passing totals inflated.',
    v3Fix:
      'Applies automatic -1.8 to -3.0 pt total drag and -6% passing/receiving yardage drag when wind >= 14 mph or rain/snow is forecast.',
    affectedMarkets: 'CHI@BUF (15 mph), BAL@PIT (14 mph), MIA@GB (14 mph), CLE@NYG',
  },
  {
    holeId: 'FIX_8_QUESTIONABLE_UNCERTAINTY_GATE',
    number: 8,
    title: 'Questionable Injury Play-Time Discount & Automatic Over-Prop Hold',
    week14Evidence:
      'Questionable Week 14 RBs D\'Andre Swift & Jahmyr Gibbs were ruled OUT before kickoff, adding -17.8 & -20.7 PPR MAE and automatic losses.',
    oldBehavior:
      'Kept Questionable starters at full play volume prior to T-90m inactive lock.',
    v3Fix:
      'Applies -12% expected snap discount on Questionable players and hard-blocks Over props at 0u until T-90m clearance.',
    affectedMarkets: 'Jahmyr Gibbs (DET Q) & Jeremiyah Love (ARI Q)',
  },
];

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function round4(v: number): number {
  return Math.round(v * 10000) / 10000;
}

function tierFromEdge(edgePct: number): FormulatedBetPrediction['confidenceTier'] {
  if (edgePct >= 6.5) return 'ELITE';
  if (edgePct >= 3.5) return 'STRONG';
  if (edgePct >= 1.8) return 'LEAN';
  return 'PASS';
}

type RawWeek15GameTuple = [
  id: string,
  slot: WeekGameSchedule['slot'],
  kickoffIso: string,
  kickoffLabel: string,
  away: string,
  home: string,
  stadium: string,
  isDome: boolean,
  weather: string,
  windMph: number,
  spreadHome: number,
  total: number,
  homeMl: number,
  awayMl: number,
  v1FairSpreadHome: number,
  v1FairTotal: number,
  trenchNote: string,
];

// Live-verified 16-Game 2026 NFL Week 15 Schedule (Thu Dec 17 TNF SF@LAC through Mon Dec 21 MNF NE@KC; ZERO Byes)
const RAW_WEEK15_GAMES: RawWeek15GameTuple[] = [
  ['2026_15_SF_LAC', 'TNF', '2026-12-17T17:15:00-08:00', 'Thu Dec 17 · 8:15 PM ET', 'SF', 'LAC', 'SoFi Stadium', true, 'Indoors · 70°F · Fast Track', 0, 10.5, 50.5, 525, -750, 9.2, 52.8, 'SF (12-1) OL YBC dominates LAC (2-11) depleted front; Deebo Samuel managing shoulder Q expected; LAC LB Henley watch.'],
  ['2026_15_SEA_PHI', 'SAT', '2026-12-19T14:00:00-08:00', 'Sat Dec 19 · 5:00 PM ET', 'SEA', 'PHI', 'Lincoln Financial Field', false, 'Cold · 37°F · Wind 10 mph', 10, 11.5, 39.5, 550, -750, 10.4, 41.2, 'SEA #3 Macdonald/Durde defense vs PHI backup QB Joe Milton III/McKee (Jalen Hurts IR blood clots).'],
  ['2026_15_CHI_BUF', 'SAT', '2026-12-19T17:20:00-08:00', 'Sat Dec 19 · 8:20 PM ET', 'CHI', 'BUF', 'Highmark Stadium', false, 'Cold & Breezy · 26°F · Wind 15 mph', 15, -2.5, 55.5, -148, 126, -3.4, 57.6, 'Heavyweight 11-2 clash: Caleb Williams & Josh Allen face 15 mph Orchard Park crosswinds off 40-37 SNF.',],
  ['2026_15_CIN_CAR', 'SUN_EARLY', '2026-12-20T10:00:00-08:00', 'Sun Dec 20 · 1:00 PM ET', 'CIN', 'CAR', 'Bank of America Stadium', false, 'Mild · 54°F · Wind 6 mph', 6, 3.5, 55.5, 154, -184, 2.2, 57.2, 'CAR coming off 52-pt surge (Hubbard 174 yds, Young 4 TDs) meets Joe Burrow & Ja\'Marr Chase indoors-like Carolina turf.'],
  ['2026_15_NO_TB', 'SUN_EARLY', '2026-12-20T10:00:00-08:00', 'Sun Dec 20 · 1:00 PM ET', 'NO', 'TB', 'Raymond James Stadium', false, 'Warm · 71°F · Wind 7 mph', 7, -6.5, 42.5, -290, 235, -7.8, 44.1, 'Baker Mayfield (4 TDs at BAL) & Bucky Irving attack NO defense without Tyler Shough/Darren Waller health boost.'],
  ['2026_15_JAX_HOU', 'SUN_EARLY', '2026-12-20T10:00:00-08:00', 'Sun Dec 20 · 1:00 PM ET', 'JAX', 'HOU', 'NRG Stadium', true, 'Dome · 72°F · Controlled', 0, -3.5, 42.5, -180, 152, -4.6, 44.3, 'AFC South showdown: JAX (9-4, held PIT to 9) faces HOU (missing David Montgomery IR, Wood Marks RB1, OL injuries).'],
  ['2026_15_IND_TEN', 'SUN_EARLY', '2026-12-20T10:00:00-08:00', 'Sun Dec 20 · 1:00 PM ET', 'IND', 'TEN', 'Nissan Stadium', false, 'Crisp · 46°F · Wind 8 mph', 8, -1.5, 47.5, -124, 104, -0.4, 49.2, 'IND off 27-0 shutout (Jonathan Taylor 31 car, Richardson 3 TDs) vs Cam Ward & Tony Pollard in Nashville.'],
  ['2026_15_BAL_PIT', 'SUN_EARLY', '2026-12-20T10:00:00-08:00', 'Sun Dec 20 · 1:00 PM ET', 'BAL', 'PIT', 'Acrisure Stadium', false, 'Cold & Blustery · 33°F · Wind 14 mph', 14, -2.5, 38.5, -142, 120, -1.4, 40.2, 'BAL QB Jacoby Brissett (Lamar IR targeting Wk 16) vs #6 Patrick Graham PIT scheme (Mason Rudolph QB1) in 14 mph river wind.'],
  ['2026_15_CLE_NYG', 'SUN_EARLY', '2026-12-20T10:00:00-08:00', 'Sun Dec 20 · 1:00 PM ET', 'CLE', 'NYG', 'MetLife Stadium', false, 'Cold · 36°F · Wind 12 mph', 12, -2.5, 39.5, -138, 118, -1.2, 40.9, 'Shedeur Sanders (30/33 vs ATL) & Mike Rutenberg #9 CLE defense visit J.J. McCarthy & Malik Nabers at cold MetLife.'],
  ['2026_15_ATL_WAS', 'SUN_EARLY', '2026-12-20T10:00:00-08:00', 'Sun Dec 20 · 1:00 PM ET', 'ATL', 'WAS', 'Northwest Stadium', false, 'Chilly · 43°F · Wind 9 mph', 9, -5.5, 41.5, -245, 200, -6.9, 43.2, 'WAS rushed for 252 yds vs HOU (Jacory Croskey-Merritt 130, Daniels 75) hosting Andy Dalton & ATL.'],
  ['2026_15_MIA_GB', 'SUN_EARLY', '2026-12-20T10:00:00-08:00', 'Sun Dec 20 · 1:00 PM ET', 'MIA', 'GB', 'Lambeau Field', false, 'Freezing Breeze · 22°F · Wind 14 mph', 14, -13.5, 42.5, -850, 575, -11.9, 44.0, 'MIA minus De\'Von Achane (IR) & Tyreek Hill faces Lambeau 22°F wind (14 mph) against Josh Jacobs & Jeff Hafley #10 GB defense.'],
  ['2026_15_NYJ_ARI', 'SUN_LATE', '2026-12-20T13:05:00-08:00', 'Sun Dec 20 · 4:05 PM ET', 'NYJ', 'ARI', 'State Farm Stadium', true, 'Dome · 72°F · Controlled', 0, 3.5, 43.5, 156, -186, 4.9, 45.1, 'ARI off Week 14 bye (Kedon Slovis QB, RB Jeremiyah Love Q returning from ankle) hosts Geno Smith, Garrett Wilson & Breece Hall.'],
  ['2026_15_DAL_LAR', 'SUN_LATE', '2026-12-20T13:25:00-08:00', 'Sun Dec 20 · 4:25 PM ET', 'DAL', 'LAR', 'SoFi Stadium', true, 'Indoors · 70°F · Fast Track', 0, -3.5, 51.5, -200, 165, -2.4, 53.2, 'DAL fresh off bye (CeeDee Lamb & Pickens healthy) visits LAR minus Puka Nacua (IR) & Davante Adams (OUT); Corum RB1.'],
  ['2026_15_DEN_LV', 'SUN_LATE', '2026-12-20T13:25:00-08:00', 'Sun Dec 20 · 4:25 PM ET', 'DEN', 'LV', 'Allegiant Stadium', true, 'Dome · 72°F · Fast Track', 0, 5.5, 44.5, 240, -300, 6.8, 46.0, 'DEN Vance Joseph defense attacks LV (Fernando Mendoza sacked 5x by LAC) while Brock Bowers looks healthier post-return.'],
  ['2026_15_DET_MIN', 'SNF', '2026-12-20T17:20:00-08:00', 'Sun Dec 20 · 8:20 PM ET', 'DET', 'MIN', 'U.S. Bank Stadium', true, 'Dome · 72°F · Loud Crowd', 0, -3.5, 45.5, -196, 163, -4.8, 47.4, 'NFC North prime time: MIN #1 Brian Flores defense (held NE to 193 yds) vs DET missing LT Penei Sewell (OUT) & RB Jahmyr Gibbs (Q ankle).'],
  ['2026_15_NE_KC', 'MNF', '2026-12-21T17:15:00-08:00', 'Mon Dec 21 · 8:15 PM ET', 'NE', 'KC', 'GEHA Field at Arrowhead Stadium', false, 'Cold · 28°F · Wind 12 mph', 12, -10.5, 38.5, -600, 450, -11.8, 39.9, 'Steve Spagnuolo #2 KC defense hosts NE (Drake Maye OUT fibula -> Tommy DeVito, A.J. Brown IR) off KC loss at CIN.'],
];

type RawWeek15PlayerTuple = [
  gameId: string,
  name: string,
  pos: 'QB' | 'RB' | 'WR' | 'TE',
  team: string,
  opp: string,
  injuryStatus: 'ACTIVE' | 'PROBABLE' | 'QUESTIONABLE',
  dkSal: number,
  fdSal: number,
  stats: PlayerProjectedStatLine,
  propMarket: PropMarket,
  bookLine: number,
  overOdds: number,
  underOdds: number,
  v1Mean: number,
  rawStd: number,
  empStd: number,
];

// 48 Active Week 15 Players across all 16 games (ZERO IR/OUT players)
const RAW_WEEK15_PLAYERS: RawWeek15PlayerTuple[] = [
  ['2026_15_SF_LAC', 'Christian McCaffrey', 'RB', 'SF', 'LAC', 'ACTIVE', 8800, 9500, { passYds: 0, passTds: 0, ints: 0, rushYds: 79, rushTds: 0.78, targets: 5.4, rec: 4.5, recYds: 39, recTds: 0.22 }, 'Rushing Yards', 66.5, -115, -115, 79.2, 18.0, 24.5],
  ['2026_15_SF_LAC', 'George Kittle', 'TE', 'SF', 'LAC', 'ACTIVE', 6400, 7200, { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 7.4, rec: 5.8, recYds: 66, recTds: 0.56 }, 'Receiving Yards', 51.5, -125, -105, 65.8, 17.5, 22.5],
  ['2026_15_SF_LAC', 'Justin Herbert', 'QB', 'LAC', 'SF', 'ACTIVE', 6500, 7400, { passYds: 236, passTds: 1.55, ints: 0.85, rushYds: 24, rushTds: 0.14, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Passing Yards', 214.5, -115, -115, 236.4, 29.0, 35.0],

  ['2026_15_SEA_PHI', 'Jaxon Smith-Njigba', 'WR', 'SEA', 'PHI', 'ACTIVE', 8400, 9000, { passYds: 0, passTds: 0, ints: 0, rushYds: 2, rushTds: 0, targets: 9.8, rec: 7.4, recYds: 96, recTds: 0.72 }, 'Receiving Yards', 86.5, -115, -115, 96.4, 20.5, 26.5],
  ['2026_15_SEA_PHI', 'Zach Charbonnet', 'RB', 'SEA', 'PHI', 'ACTIVE', 6300, 6900, { passYds: 0, passTds: 0, ints: 0, rushYds: 74, rushTds: 0.68, targets: 3.0, rec: 2.4, recYds: 19, recTds: 0.08 }, 'Rushing Yards', 62.5, -114, -116, 74.1, 17.0, 23.0],
  ['2026_15_SEA_PHI', 'Saquon Barkley', 'RB', 'PHI', 'SEA', 'ACTIVE', 7600, 8200, { passYds: 0, passTds: 0, ints: 0, rushYds: 76, rushTds: 0.42, targets: 3.5, rec: 2.7, recYds: 20, recTds: 0.06 }, 'Rushing Yards', 79.5, -112, -118, 76.2, 18.5, 24.5],

  ['2026_15_CHI_BUF', 'Josh Allen', 'QB', 'BUF', 'CHI', 'ACTIVE', 8700, 9400, { passYds: 268, passTds: 2.40, ints: 0.70, rushYds: 44, rushTds: 0.52, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Rushing Yards', 36.5, -115, -115, 44.2, 14.5, 19.5],
  ['2026_15_CHI_BUF', 'James Cook', 'RB', 'BUF', 'CHI', 'ACTIVE', 7300, 7900, { passYds: 0, passTds: 0, ints: 0, rushYds: 86, rushTds: 0.74, targets: 3.6, rec: 2.9, recYds: 25, recTds: 0.16 }, 'Rushing Yards', 74.5, -114, -116, 86.4, 18.5, 24.0],
  ['2026_15_CHI_BUF', 'Caleb Williams', 'QB', 'CHI', 'BUF', 'ACTIVE', 7500, 8300, { passYds: 274, passTds: 2.15, ints: 0.75, rushYds: 28, rushTds: 0.22, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Passing Yards', 262.5, -114, -116, 274.2, 30.0, 36.0],

  ['2026_15_CIN_CAR', "Ja'Marr Chase", 'WR', 'CIN', 'CAR', 'ACTIVE', 8800, 9400, { passYds: 0, passTds: 0, ints: 0, rushYds: 2, rushTds: 0, targets: 11.2, rec: 8.1, recYds: 108, recTds: 0.82 }, 'Receiving Yards', 96.5, -115, -115, 108.1, 22.0, 27.5],
  ['2026_15_CIN_CAR', 'Chuba Hubbard', 'RB', 'CAR', 'CIN', 'ACTIVE', 7600, 8300, { passYds: 0, passTds: 0, ints: 0, rushYds: 98, rushTds: 0.88, targets: 3.2, rec: 2.6, recYds: 21, recTds: 0.08 }, 'Rushing Yards', 88.5, -114, -116, 98.4, 20.0, 26.5],
  ['2026_15_CIN_CAR', 'Bryce Young', 'QB', 'CAR', 'CIN', 'ACTIVE', 6900, 7800, { passYds: 271, passTds: 2.25, ints: 0.70, rushYds: 16, rushTds: 0.14, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Passing Yards', 252.5, -115, -115, 271.2, 29.5, 35.5],

  ['2026_15_NO_TB', 'Baker Mayfield', 'QB', 'TB', 'NO', 'ACTIVE', 7200, 8100, { passYds: 266, passTds: 2.25, ints: 0.65, rushYds: 14, rushTds: 0.08, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Passing Yards', 248.5, -114, -116, 266.2, 29.5, 35.0],
  ['2026_15_NO_TB', 'Bucky Irving', 'RB', 'TB', 'NO', 'ACTIVE', 6800, 7400, { passYds: 0, passTds: 0, ints: 0, rushYds: 79, rushTds: 0.68, targets: 4.1, rec: 3.4, recYds: 27, recTds: 0.12 }, 'Rushing Yards', 68.5, -115, -115, 79.1, 18.0, 23.5],
  ['2026_15_NO_TB', 'Chris Olave', 'WR', 'NO', 'TB', 'ACTIVE', 7400, 8000, { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 9.6, rec: 6.7, recYds: 91, recTds: 0.56 }, 'Receiving Yards', 82.5, -115, -115, 91.2, 20.5, 26.5],

  ['2026_15_JAX_HOU', 'Nico Collins', 'WR', 'HOU', 'JAX', 'ACTIVE', 7900, 8500, { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 9.7, rec: 6.8, recYds: 94, recTds: 0.62 }, 'Receiving Yards', 83.5, -115, -115, 94.2, 20.5, 26.5],
  ['2026_15_JAX_HOU', 'Woody Marks', 'RB', 'HOU', 'JAX', 'ACTIVE', 5900, 6500, { passYds: 0, passTds: 0, ints: 0, rushYds: 64, rushTds: 0.52, targets: 3.8, rec: 3.0, recYds: 24, recTds: 0.10 }, 'Rushing Yards', 56.5, -114, -116, 64.2, 16.5, 22.0],
  ['2026_15_JAX_HOU', 'Trevor Lawrence', 'QB', 'JAX', 'HOU', 'ACTIVE', 6400, 7400, { passYds: 234, passTds: 1.65, ints: 0.70, rushYds: 21, rushTds: 0.16, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Passing Yards', 224.5, -114, -116, 234.1, 28.5, 34.5],

  ['2026_15_IND_TEN', 'Jonathan Taylor', 'RB', 'IND', 'TEN', 'ACTIVE', 8200, 8900, { passYds: 0, passTds: 0, ints: 0, rushYds: 99, rushTds: 0.86, targets: 3.4, rec: 2.8, recYds: 22, recTds: 0.12 }, 'Rushing Yards', 89.5, -116, -114, 99.4, 21.0, 26.5],
  ['2026_15_IND_TEN', 'Anthony Richardson', 'QB', 'IND', 'TEN', 'ACTIVE', 6700, 7600, { passYds: 214, passTds: 1.75, ints: 0.85, rushYds: 48, rushTds: 0.44, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Rushing Yards', 41.5, -115, -115, 48.2, 15.0, 20.5],
  ['2026_15_IND_TEN', 'Tony Pollard', 'RB', 'TEN', 'IND', 'ACTIVE', 6500, 7100, { passYds: 0, passTds: 0, ints: 0, rushYds: 74, rushTds: 0.58, targets: 3.6, rec: 2.9, recYds: 22, recTds: 0.12 }, 'Rushing Yards', 66.5, -115, -115, 74.1, 17.5, 23.0],

  ['2026_15_BAL_PIT', 'Derrick Henry', 'RB', 'BAL', 'PIT', 'ACTIVE', 7500, 8200, { passYds: 0, passTds: 0, ints: 0, rushYds: 78, rushTds: 0.68, targets: 1.4, rec: 1.0, recYds: 8, recTds: 0.04 }, 'Rushing Yards', 79.5, -112, -118, 78.2, 20.0, 26.5],
  ['2026_15_BAL_PIT', 'Zay Flowers', 'WR', 'BAL', 'PIT', 'ACTIVE', 6800, 7400, { passYds: 0, passTds: 0, ints: 0, rushYds: 4, rushTds: 0, targets: 8.6, rec: 6.1, recYds: 81, recTds: 0.46 }, 'Receiving Yards', 71.5, -115, -115, 81.2, 19.0, 25.0],
  ['2026_15_BAL_PIT', 'DK Metcalf', 'WR', 'PIT', 'BAL', 'ACTIVE', 6700, 7300, { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 7.9, rec: 5.1, recYds: 72, recTds: 0.48 }, 'Receiving Yards', 63.5, -114, -116, 72.1, 19.5, 25.5],

  ['2026_15_CLE_NYG', 'Malik Nabers', 'WR', 'NYG', 'CLE', 'ACTIVE', 7300, 7900, { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 9.8, rec: 6.8, recYds: 81, recTds: 0.48 }, 'Receiving Yards', 72.5, -115, -115, 81.1, 19.0, 25.0],
  ['2026_15_CLE_NYG', 'Shedeur Sanders', 'QB', 'CLE', 'NYG', 'ACTIVE', 6100, 7100, { passYds: 229, passTds: 1.55, ints: 0.65, rushYds: 14, rushTds: 0.12, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Passing Yards', 216.5, -114, -116, 229.2, 27.5, 34.0],
  ['2026_15_CLE_NYG', 'Cam Skattebo', 'RB', 'NYG', 'CLE', 'ACTIVE', 6100, 6700, { passYds: 0, passTds: 0, ints: 0, rushYds: 66, rushTds: 0.54, targets: 3.4, rec: 2.7, recYds: 21, recTds: 0.10 }, 'Rushing Yards', 58.5, -115, -115, 66.2, 17.0, 22.5],

  ['2026_15_ATL_WAS', 'Jayden Daniels', 'QB', 'WAS', 'ATL', 'ACTIVE', 7700, 8500, { passYds: 226, passTds: 1.65, ints: 0.55, rushYds: 58, rushTds: 0.48, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Rushing Yards', 49.5, -115, -115, 58.2, 15.5, 20.5],
  ['2026_15_ATL_WAS', 'Jacory Croskey-Merritt', 'RB', 'WAS', 'ATL', 'ACTIVE', 6600, 7200, { passYds: 0, passTds: 0, ints: 0, rushYds: 86, rushTds: 0.72, targets: 2.2, rec: 1.7, recYds: 14, recTds: 0.05 }, 'Rushing Yards', 74.5, -115, -115, 86.4, 18.5, 24.5],
  ['2026_15_ATL_WAS', 'Bijan Robinson', 'RB', 'ATL', 'WAS', 'ACTIVE', 7700, 8400, { passYds: 0, passTds: 0, ints: 0, rushYds: 69, rushTds: 0.48, targets: 5.1, rec: 4.1, recYds: 33, recTds: 0.14 }, 'Rush + Rec Yards', 104.5, -114, -116, 102.2, 21.0, 26.5],

  ['2026_15_MIA_GB', 'Josh Jacobs', 'RB', 'GB', 'MIA', 'ACTIVE', 7900, 8600, { passYds: 0, passTds: 0, ints: 0, rushYds: 96, rushTds: 0.88, targets: 2.9, rec: 2.3, recYds: 18, recTds: 0.08 }, 'Rushing Yards', 84.5, -115, -115, 96.2, 19.5, 25.0],
  ['2026_15_MIA_GB', 'Jordan Love', 'QB', 'GB', 'MIA', 'ACTIVE', 6900, 7800, { passYds: 254, passTds: 2.10, ints: 0.65, rushYds: 12, rushTds: 0.08, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Passing Yards', 241.5, -114, -116, 254.2, 28.5, 34.5],
  ['2026_15_MIA_GB', 'Jaylen Wright', 'RB', 'MIA', 'GB', 'ACTIVE', 5500, 6100, { passYds: 0, passTds: 0, ints: 0, rushYds: 52, rushTds: 0.36, targets: 3.4, rec: 2.7, recYds: 21, recTds: 0.08 }, 'Rushing Yards', 48.5, -114, -116, 52.1, 16.0, 21.5],

  ['2026_15_NYJ_ARI', 'Garrett Wilson', 'WR', 'NYJ', 'ARI', 'ACTIVE', 7300, 7900, { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 9.4, rec: 6.5, recYds: 84, recTds: 0.56 }, 'Receiving Yards', 74.5, -115, -115, 84.2, 19.5, 25.5],
  ['2026_15_NYJ_ARI', 'Breece Hall', 'RB', 'NYJ', 'ARI', 'ACTIVE', 6900, 7500, { passYds: 0, passTds: 0, ints: 0, rushYds: 74, rushTds: 0.60, targets: 4.1, rec: 3.3, recYds: 26, recTds: 0.12 }, 'Rushing Yards', 69.5, -114, -116, 74.1, 18.0, 24.0],
  ['2026_15_NYJ_ARI', 'Jeremiyah Love', 'RB', 'ARI', 'NYJ', 'QUESTIONABLE', 6400, 7000, { passYds: 0, passTds: 0, ints: 0, rushYds: 66, rushTds: 0.52, targets: 3.4, rec: 2.6, recYds: 20, recTds: 0.08 }, 'Rushing Yards', 59.5, -115, -115, 66.2, 18.5, 25.0],

  ['2026_15_DAL_LAR', 'CeeDee Lamb', 'WR', 'DAL', 'LAR', 'ACTIVE', 8500, 9100, { passYds: 0, passTds: 0, ints: 0, rushYds: 3, rushTds: 0, targets: 10.6, rec: 7.7, recYds: 99, recTds: 0.68 }, 'Receiving Yards', 88.5, -115, -115, 99.4, 21.0, 26.5],
  ['2026_15_DAL_LAR', 'Blake Corum', 'RB', 'LAR', 'DAL', 'ACTIVE', 6600, 7200, { passYds: 0, passTds: 0, ints: 0, rushYds: 81, rushTds: 0.68, targets: 2.8, rec: 2.2, recYds: 18, recTds: 0.08 }, 'Rushing Yards', 71.5, -114, -116, 81.2, 18.0, 23.5],
  ['2026_15_DAL_LAR', 'Matthew Stafford', 'QB', 'LAR', 'DAL', 'ACTIVE', 6600, 7500, { passYds: 264, passTds: 1.95, ints: 0.85, rushYds: 2, rushTds: 0.02, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Passing Yards', 251.5, -114, -116, 264.1, 29.0, 35.0],

  ['2026_15_DEN_LV', 'Bo Nix', 'QB', 'DEN', 'LV', 'ACTIVE', 6900, 7800, { passYds: 256, passTds: 1.95, ints: 0.65, rushYds: 24, rushTds: 0.22, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Passing Yards', 243.5, -114, -116, 256.2, 28.0, 34.0],
  ['2026_15_DEN_LV', 'Brock Bowers', 'TE', 'LV', 'DEN', 'ACTIVE', 6900, 7500, { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 9.2, rec: 6.9, recYds: 77, recTds: 0.46 }, 'Receiving Yards', 66.5, -115, -115, 77.2, 18.5, 24.0],
  ['2026_15_DEN_LV', 'Ashton Jeanty', 'RB', 'LV', 'DEN', 'ACTIVE', 7100, 7700, { passYds: 0, passTds: 0, ints: 0, rushYds: 74, rushTds: 0.56, targets: 4.4, rec: 3.5, recYds: 26, recTds: 0.10 }, 'Rushing Yards', 69.5, -114, -116, 74.1, 18.0, 24.5],

  ['2026_15_DET_MIN', 'Justin Jefferson', 'WR', 'MIN', 'DET', 'ACTIVE', 8600, 9200, { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 10.4, rec: 7.4, recYds: 98, recTds: 0.64 }, 'Receiving Yards', 87.5, -115, -115, 98.4, 21.0, 26.5],
  ['2026_15_DET_MIN', 'Amon-Ra St. Brown', 'WR', 'DET', 'MIN', 'ACTIVE', 8200, 8800, { passYds: 0, passTds: 0, ints: 0, rushYds: 2, rushTds: 0, targets: 10.1, rec: 7.8, recYds: 86, recTds: 0.56 }, 'Receptions', 7.5, -116, -114, 7.8, 1.7, 2.2],
  ['2026_15_DET_MIN', 'Jahmyr Gibbs', 'RB', 'DET', 'MIN', 'QUESTIONABLE', 7400, 8100, { passYds: 0, passTds: 0, ints: 0, rushYds: 69, rushTds: 0.54, targets: 4.6, rec: 3.7, recYds: 31, recTds: 0.14 }, 'Rush + Rec Yards', 96.5, -115, -115, 100.2, 21.0, 28.0],

  ['2026_15_NE_KC', 'Patrick Mahomes', 'QB', 'KC', 'NE', 'ACTIVE', 7500, 8400, { passYds: 256, passTds: 2.05, ints: 0.60, rushYds: 19, rushTds: 0.12, targets: 0, rec: 0, recYds: 0, recTds: 0 }, 'Passing Yards', 248.5, -114, -116, 256.2, 29.0, 35.0],
  ['2026_15_NE_KC', 'Travis Kelce', 'TE', 'KC', 'NE', 'ACTIVE', 6400, 7100, { passYds: 0, passTds: 0, ints: 0, rushYds: 0, rushTds: 0, targets: 8.6, rec: 6.4, recYds: 69, recTds: 0.54 }, 'Receiving Yards', 58.5, -115, -115, 69.2, 17.5, 23.0],
  ['2026_15_NE_KC', 'Rhamondre Stevenson', 'RB', 'NE', 'KC', 'ACTIVE', 5600, 6200, { passYds: 0, passTds: 0, ints: 0, rushYds: 48, rushTds: 0.34, targets: 3.4, rec: 2.7, recYds: 20, recTds: 0.06 }, 'Rushing Yards', 46.5, -114, -116, 48.1, 15.5, 21.5],
];

const V2_W15_DC_ADJUSTMENTS: Record<
  string,
  { fairSpreadDelta: number; fairTotalDelta: number; note: string }
> = {
  '2026_15_SF_LAC': {
    fairSpreadDelta: 0.9,
    fairTotalDelta: -1.6,
    note: 'LAC #25 O\'Leary defense vs Robert Saleh SF #8 scheme trims LAC efficiency slightly.',
  },
  '2026_15_SEA_PHI': {
    fairSpreadDelta: 1.4,
    fairTotalDelta: -1.9,
    note: 'SEA #3 Macdonald/Durde (0.45 dampener) clamps backup PHI QB Joe Milton III.',
  },
  '2026_15_CHI_BUF': {
    fairSpreadDelta: 0.4,
    fairTotalDelta: -1.5,
    note: 'Orchard Park 15 mph crosswind trims shootout ceiling 57.6 -> 56.1.',
  },
  '2026_15_BAL_PIT': {
    fairSpreadDelta: -0.9,
    fairTotalDelta: -1.8,
    note: 'Patrick Graham #6 PIT (0.55 dampener) suppresses BAL Brissett pass efficiency.',
  },
  '2026_15_CLE_NYG': {
    fairSpreadDelta: 0.8,
    fairTotalDelta: -1.3,
    note: 'Mike Rutenberg #9 CLE defense dampens NYG passing at cold MetLife.',
  },
  '2026_15_MIA_GB': {
    fairSpreadDelta: -1.1,
    fairTotalDelta: -1.7,
    note: 'Jeff Hafley #10 GB at Lambeau wind isolates Achane-less MIA.',
  },
  '2026_15_DET_MIN': {
    fairSpreadDelta: -0.8,
    fairTotalDelta: -2.1,
    note: 'Brian Flores #1 MIN (0.42 dampener, 96 disguise) + DET LT Sewell OUT & Gibbs Q.',
  },
  '2026_15_NE_KC': {
    fairSpreadDelta: -0.7,
    fairTotalDelta: -1.9,
    note: 'Steve Spagnuolo #2 KC (0.45 dampener) vs backup NE QB Tommy DeVito.',
  },
};

const PROP_MEDIAN_RATIO: Record<PropMarket, number> = {
  'Receiving Yards': 0.905,
  'Rushing Yards': 0.915,
  'Rush + Rec Yards': 0.915,
  Receptions: 0.945,
  'Passing Yards': 0.97,
  'Passing TDs': 0.93,
  'Pass Completions': 0.97,
  'Anytime TD': 0.9,
};

function computeScorecardForWeek15(
  bets: FormulatedBetPrediction[],
  fantasy: MultiFormatFantasyProjection[]
): SnapshotScorecard {
  const gradedBets = bets.filter((b) => b.status === 'GRADED');
  const gradedFant = fantasy.filter((f) => f.actualPpr !== null);
  let wins = 0;
  let losses = 0;
  let pushes = 0;
  let flatPnl = 0;
  let kellyRisked = 0;
  let kellyPnl = 0;
  let brierSum = 0;

  for (const b of gradedBets) {
    if (b.outcome === 'WIN') {
      wins += 1;
      const dec =
        b.oddsAmerican > 0 ? b.oddsAmerican / 100 : 100 / Math.abs(b.oddsAmerican);
      flatPnl += dec;
    } else if (b.outcome === 'LOSS') {
      losses += 1;
      flatPnl -= 1;
    } else if (b.outcome === 'PUSH') {
      pushes += 1;
    }
    kellyRisked += b.kellyUnits;
    kellyPnl += b.profitUnits || 0;
    brierSum += b.brierError || 0;
  }

  let maeSum = 0;
  for (const f of gradedFant) {
    maeSum += f.absErrorPpr || 0;
  }

  return {
    gradedGamesCount: 0,
    totalBetsGraded: gradedBets.length,
    wins,
    losses,
    pushes,
    flatUnitsPnl: round2(flatPnl),
    kellyRiskedUnits: round2(kellyRisked),
    kellyUnitsPnl: round2(kellyPnl),
    kellyRoiPct: kellyRisked > 0 ? round1((kellyPnl / kellyRisked) * 100) : 0,
    avgBrierScore: gradedBets.length > 0 ? round4(brierSum / gradedBets.length) : 0,
    fantasyPlayersGraded: gradedFant.length,
    fantasyMaePpr: gradedFant.length > 0 ? round2(maeSum / gradedFant.length) : 0,
  };
}

function buildFantasyFromStatLine(
  gameId: string,
  playerName: string,
  position: 'QB' | 'RB' | 'WR' | 'TE',
  team: string,
  opp: string,
  dkSal: number,
  fdSal: number,
  s: PlayerProjectedStatLine,
  modelStd: number,
  modelVersion: string
): MultiFormatFantasyProjection {
  const standardBase =
    s.passYds * 0.04 +
    s.passTds * 4 -
    s.ints * 2 +
    (s.rushYds + s.recYds) * 0.1 +
    (s.rushTds + s.recTds) * 6;
  const stdProj = round1(standardBase);
  const halfPprProj = round1(standardBase + s.rec * 0.5);
  const pprProj = round1(standardBase + s.rec);
  const tepProj = position === 'TE' ? round1(pprProj + s.rec * 0.5) : pprProj;
  const pass6Proj = round1(pprProj + s.passTds * 2);
  const pprStd = position === 'QB' ? 5.8 : Math.max(4.2, modelStd * 0.24);
  const floorP10 = round1(Math.max(1.5, pprProj - pprStd * 1.28));
  const ceilingP90 = round1(pprProj + pprStd * 1.28);

  return {
    projId: `${gameId}:FANTASY:${playerName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}:${modelVersion}`,
    season: 2026,
    week: 15,
    gameId,
    playerName,
    position,
    team,
    opponent: opp,
    modelVersion,
    pprProj,
    halfPprProj,
    stdProj,
    tepProj,
    pass6Proj,
    floorP10,
    ceilingP90,
    dkSalary: dkSal,
    fdSalary: fdSal,
    dkValuePer1k: round2(pprProj / (dkSal / 1000)),
    fdValuePer1k: round2(pprProj / (fdSal / 1000)),
    statLine: s,
    actualPpr: null,
    actualHalfPpr: null,
    actualStd: null,
    actualTep: null,
    absErrorPpr: null,
    actualStatLine: null,
  };
}

function summarizeModel(
  modelKey: 'v1' | 'v2' | 'v3',
  snap: AnalysisVariantSnapshot
): Week15ModelSummaryMetrics {
  const props = snap.bets.filter((b) => b.category === 'PLAYER_PROP');
  const propOversCount = props.filter(
    (b) => b.kellyUnits > 0 && b.pick.startsWith('OVER')
  ).length;
  const propUndersCount = props.filter(
    (b) => b.kellyUnits > 0 && b.pick.startsWith('UNDER')
  ).length;
  const propPassCount = props.filter((b) => b.kellyUnits <= 0).length;
  const qualifyingBets = snap.bets.filter((b) => b.kellyUnits > 0).length;
  const totalKellyRisked = round2(
    snap.bets.reduce((sum, b) => sum + b.kellyUnits, 0)
  );
  const meanFantasyPpr = round2(
    snap.fantasy.reduce((sum, f) => sum + f.pprProj, 0) /
      Math.max(1, snap.fantasy.length)
  );

  return {
    modelKey,
    versionLabel: snap.label,
    totalBets: snap.bets.length,
    qualifyingBets,
    passCount: snap.bets.length - qualifyingBets,
    totalKellyRisked,
    propOversCount,
    propUndersCount,
    propPassCount,
    meanFantasyPpr,
    scorecard: snap.scorecard,
  };
}

export function buildWeek15MultiModelState(): Week15MultiModelState {
  const generatedAtIso = '2026-12-17T22:45:00.000Z';

  // --- BUILD SCHEDULES FOR V1, V2, V3 ---
  const buildScheduleVariant = (variant: 'v1' | 'v2' | 'v3'): WeekGameSchedule[] => {
    return RAW_WEEK15_GAMES.map((g) => {
      const [
        gameId,
        slot,
        kickoffIso,
        kickoffLabel,
        awayTeam,
        homeTeam,
        stadium,
        isDome,
        weatherSummary,
        windMph,
        vegasSpreadHome,
        vegasTotal,
        homeMoneyline,
        awayMoneyline,
        v1FairSpreadHome,
        v1FairTotal,
        trenchEdgeNote,
      ] = g;

      const dcSpec = V2_W15_DC_ADJUSTMENTS[gameId];
      let fairSpread = v1FairSpreadHome;
      let fairTotal = v1FairTotal;

      if (variant === 'v2' || variant === 'v3') {
        if (dcSpec) {
          fairSpread = round1(fairSpread + dcSpec.fairSpreadDelta);
          fairTotal = round1(fairTotal + dcSpec.fairTotalDelta);
        }
      }

      if (variant === 'v3') {
        // Fix 7: Explicit outdoor cold/wind passing & scoring drag
        const windDrag = !isDome && windMph >= 14 ? -2.2 : !isDome && windMph >= 12 ? -1.1 : 0;
        // Shrink fair spread/total 15% toward efficient Vegas close to preserve empirical signal
        fairSpread = round1(0.15 * vegasSpreadHome + 0.85 * fairSpread);
        fairTotal = round1(0.15 * vegasTotal + 0.85 * (fairTotal + windDrag));
      }

      const impliedHomePts = round1((vegasTotal - vegasSpreadHome) / 2);
      const impliedAwayPts = round1((vegasTotal + vegasSpreadHome) / 2);
      const modelHomePts = round1((fairTotal - fairSpread) / 2);
      const modelAwayPts = round1((fairTotal + fairSpread) / 2);

      const rawHomeWinProb = round4(
        1 - normalCdf(0, -fairSpread, variant === 'v3' ? 13.6 : 13.4)
      );
      let modelHomeWinProb = rawHomeWinProb;
      if (variant === 'v3') {
        // Fix 3: De-vigged consensus implied probability & heavy-spread anchoring
        const rawHomeImp = americanToImpliedProb(homeMoneyline);
        const rawAwayImp = americanToImpliedProb(awayMoneyline);
        const pFairHome = rawHomeImp / Math.max(0.001, rawHomeImp + rawAwayImp);
        const marketBlend = Math.abs(vegasSpreadHome) >= 7.0 ? 0.55 : 0.35;
        modelHomeWinProb = round4(
          marketBlend * pFairHome + (1 - marketBlend) * rawHomeWinProb
        );
      }

      return {
        gameId,
        season: 2026,
        week: 15,
        slot,
        kickoffIso,
        kickoffLabel,
        awayTeam,
        homeTeam,
        stadium,
        isDome,
        weatherSummary,
        vegasSpreadHome,
        vegasTotal,
        homeMoneyline,
        awayMoneyline,
        modelFairSpreadHome: fairSpread,
        modelFairTotal: fairTotal,
        modelHomeWinProb,
        impliedHomePts,
        impliedAwayPts,
        modelHomePts,
        modelAwayPts,
        trenchEdgeNote:
          variant === 'v3' && dcSpec
            ? `${trenchEdgeNote} · V3 Calibration: ${dcSpec.note}`
            : trenchEdgeNote,
        status: 'SCHEDULED',
      };
    });
  };

  const schedV1 = buildScheduleVariant('v1');
  const schedV2 = buildScheduleVariant('v2');
  const schedV3 = buildScheduleVariant('v3');

  const buildVariantSnapshot = (
    variant: 'v1' | 'v2' | 'v3',
    modelVersion: string,
    label: string,
    methodologyNotes: string,
    schedule: WeekGameSchedule[]
  ): AnalysisVariantSnapshot => {
    const bets: FormulatedBetPrediction[] = [];
    const fantasy: MultiFormatFantasyProjection[] = [];
    const gameMeta = new Map(RAW_WEEK15_GAMES.map((r) => [r[0], r]));
    const gameMap = new Map(schedule.map((g) => [g.gameId, g]));

    const spreadStd = variant === 'v3' ? 13.6 : 12.8;
    const totalStd = variant === 'v3' ? 13.8 : 9.8;

    for (const g of schedule) {
      // 1. Point Spread
      const homeEdgeSpread = g.vegasSpreadHome - g.modelFairSpreadHome;
      const takeHome = homeEdgeSpread > 0;
      const spreadPickRaw = takeHome
        ? `${g.homeTeam} ${g.vegasSpreadHome > 0 ? `+${g.vegasSpreadHome}` : g.vegasSpreadHome}`
        : `${g.awayTeam} ${g.vegasSpreadHome < 0 ? `+${Math.abs(g.vegasSpreadHome)}` : -g.vegasSpreadHome}`;
      const spreadProb = takeHome
        ? round4(1 - normalCdf(-g.vegasSpreadHome, -g.modelFairSpreadHome, spreadStd))
        : round4(normalCdf(-g.vegasSpreadHome, -g.modelFairSpreadHome, spreadStd));
      const spreadImplied = americanToImpliedProb(-110);
      const spreadEdgePct = round1((spreadProb - spreadImplied) * 100);
      const spreadPass = variant === 'v3' && spreadEdgePct < 1.5;
      const spreadKelly = spreadPass
        ? 0
        : computeQuarterKellyUnits(spreadProb, -110, variant === 'v1' ? 3.0 : 2.0);

      bets.push({
        betId: `${g.gameId}:SPREAD`,
        season: 2026,
        week: 15,
        gameId: g.gameId,
        kickoffIso: g.kickoffIso,
        category: 'GAME_LINE',
        market: 'Point Spread',
        playerName: null,
        position: null,
        team: takeHome ? g.homeTeam : g.awayTeam,
        opponent: takeHome ? g.awayTeam : g.homeTeam,
        pick: spreadPass ? `PASS (${spreadPickRaw})` : spreadPickRaw,
        sportsbookLine: g.vegasSpreadHome,
        oddsAmerican: -110,
        modelProjection: g.modelFairSpreadHome,
        modelStdDev: spreadStd,
        modelProb: spreadProb,
        impliedProb: spreadImplied,
        edgePct: spreadEdgePct,
        kellyUnits: spreadKelly,
        confidenceTier: spreadPass ? 'PASS' : tierFromEdge(spreadEdgePct),
        modelVersion,
        status: 'PENDING',
        closingLine: null,
        actualValue: null,
        outcome: null,
        profitUnits: null,
        clvPct: null,
        brierError: null,
        featureDrivers: { olYbcWeight: 0.34, olPbwrWeight: 0.33, qbTargetCpoeWeight: 0.33 },
      });

      // 2. Game Total
      const takeOver = g.modelFairTotal >= g.vegasTotal;
      const totalPickRaw = `${takeOver ? 'OVER' : 'UNDER'} ${g.vegasTotal}`;
      const totalProb = takeOver
        ? round4(1 - normalCdf(g.vegasTotal, g.modelFairTotal, totalStd))
        : round4(normalCdf(g.vegasTotal, g.modelFairTotal, totalStd));
      const totalImplied = americanToImpliedProb(-110);
      const totalEdgePct = round1((totalProb - totalImplied) * 100);
      const totalPass = variant === 'v3' && totalEdgePct < 1.8;
      const totalKelly = totalPass
        ? 0
        : computeQuarterKellyUnits(totalProb, -110, variant === 'v1' ? 3.0 : 1.75);

      bets.push({
        betId: `${g.gameId}:TOTAL`,
        season: 2026,
        week: 15,
        gameId: g.gameId,
        kickoffIso: g.kickoffIso,
        category: 'GAME_LINE',
        market: 'Game Total',
        playerName: null,
        position: null,
        team: g.awayTeam,
        opponent: g.homeTeam,
        pick: totalPass ? `PASS (${totalPickRaw})` : totalPickRaw,
        sportsbookLine: g.vegasTotal,
        oddsAmerican: -110,
        modelProjection: g.modelFairTotal,
        modelStdDev: totalStd,
        modelProb: totalProb,
        impliedProb: totalImplied,
        edgePct: totalEdgePct,
        kellyUnits: totalKelly,
        confidenceTier: totalPass ? 'PASS' : tierFromEdge(totalEdgePct),
        modelVersion,
        status: 'PENDING',
        closingLine: null,
        actualValue: null,
        outcome: null,
        profitUnits: null,
        clvPct: null,
        brierError: null,
        featureDrivers: { paceWeight: 0.40, weatherWindWeight: 0.35, qbTargetCpoeWeight: 0.25 },
      });

      // 3. Moneyline
      const homeWinProb = g.modelHomeWinProb;
      const awayWinProb = round4(1 - homeWinProb);
      const rawHomeImp = americanToImpliedProb(g.homeMoneyline);
      const rawAwayImp = americanToImpliedProb(g.awayMoneyline);
      const devigHomeImp =
        variant === 'v3'
          ? round4(rawHomeImp / (rawHomeImp + rawAwayImp))
          : rawHomeImp;
      const devigAwayImp =
        variant === 'v3'
          ? round4(rawAwayImp / (rawHomeImp + rawAwayImp))
          : rawAwayImp;
      const homeMlEdge = (homeWinProb - devigHomeImp) * 100;
      const awayMlEdge = (awayWinProb - devigAwayImp) * 100;
      const pickHomeMl = homeMlEdge >= awayMlEdge;
      const mlTeam = pickHomeMl ? g.homeTeam : g.awayTeam;
      const mlOpp = pickHomeMl ? g.awayTeam : g.homeTeam;
      const mlOdds = pickHomeMl ? g.homeMoneyline : g.awayMoneyline;
      const mlProb = pickHomeMl ? homeWinProb : awayWinProb;
      const mlImplied = pickHomeMl ? rawHomeImp : rawAwayImp;
      const mlEdgePct = round1((mlProb - mlImplied) * 100);
      const minMlEdge = mlOdds > 220 ? 4.5 : 2.5;
      const mlPass = variant === 'v3' && mlEdgePct < minMlEdge;
      const mlPickRaw = `${mlTeam} ML (${mlOdds > 0 ? `+${mlOdds}` : mlOdds})`;
      const mlKelly = mlPass
        ? 0
        : computeQuarterKellyUnits(mlProb, mlOdds, variant === 'v1' ? 3.0 : 1.5);

      bets.push({
        betId: `${g.gameId}:MONEYLINE`,
        season: 2026,
        week: 15,
        gameId: g.gameId,
        kickoffIso: g.kickoffIso,
        category: 'GAME_LINE',
        market: 'Moneyline',
        playerName: null,
        position: null,
        team: mlTeam,
        opponent: mlOpp,
        pick: mlPass ? `PASS (${mlPickRaw})` : mlPickRaw,
        sportsbookLine: mlOdds,
        oddsAmerican: mlOdds,
        modelProjection: round1(mlProb * 100),
        modelStdDev: 0,
        modelProb: mlProb,
        impliedProb: mlImplied,
        edgePct: mlEdgePct,
        kellyUnits: mlKelly,
        confidenceTier: mlPass ? 'PASS' : tierFromEdge(mlEdgePct),
        modelVersion,
        status: 'PENDING',
        closingLine: null,
        actualValue: null,
        outcome: null,
        profitUnits: null,
        clvPct: null,
        brierError: null,
        featureDrivers: { qbTargetCpoeWeight: 0.35, olPbwrWeight: 0.35, redZoneUsageWeight: 0.3 },
      });
    }

    // Player props & multi-format fantasy projections
    for (const p of RAW_WEEK15_PLAYERS) {
      const [
        gameId,
        playerName,
        pos,
        team,
        opp,
        injuryStatus,
        dkSal,
        fdSal,
        baseStats,
        propMarket,
        bookLine,
        overOdds,
        underOdds,
        v1Mean,
        rawStd,
        empStd,
      ] = p;

      const game = gameMap.get(gameId)!;
      const meta = gameMeta.get(gameId)!;
      const isDome = meta[7];
      const windMph = meta[9];
      const teamSpread =
        team === game.homeTeam ? game.vegasSpreadHome : -game.vegasSpreadHome;

      const stats = structuredClone(baseStats);
      let adjustedMean = v1Mean;
      const modelStd = variant === 'v1' ? rawStd : empStd;

      if (variant === 'v2') {
        // V2: DC scheme & weather small adjustment + empirical stdDev
        const oppDc = getDefensiveSystemProfile(opp);
        const schemeTrim =
          oppDc.nflRank <= 6 ? -0.05 : oppDc.nflRank >= 24 ? 0.03 : 0;
        if (schemeTrim !== 0) {
          adjustedMean = round1(adjustedMean * (1 + schemeTrim));
          stats.passYds = round1(stats.passYds * (1 + schemeTrim));
          stats.rushYds = round1(stats.rushYds * (1 + schemeTrim));
          stats.recYds = round1(stats.recYds * (1 + schemeTrim));
        }
      } else if (variant === 'v3') {
        // Fix 5: Fantasy TD conservation (-10%) & implied points calibration
        const teamImpPts =
          team === game.homeTeam ? game.impliedHomePts : game.impliedAwayPts;
        const scoringScale = Math.min(1.06, Math.max(0.84, teamImpPts / 22.8));
        stats.passTds = round2(stats.passTds * 0.90 * scoringScale);
        stats.rushTds = round2(stats.rushTds * 0.90 * scoringScale);
        stats.recTds = round2(stats.recTds * 0.90 * scoringScale);

        // Fix 6: Game-script coupling
        if (pos === 'RB' && teamSpread >= 3.5) {
          const rushDrag = Math.max(0.84, 1 - (teamSpread - 2.0) * 0.009);
          stats.rushYds = round1(stats.rushYds * rushDrag);
          stats.rec = round1(stats.rec + 0.25);
          stats.recYds = round1(stats.recYds + 2.0);
          if (propMarket === 'Rushing Yards' || propMarket === 'Rush + Rec Yards') {
            adjustedMean = round1(adjustedMean * rushDrag);
          }
        } else if (pos === 'QB' && teamSpread <= -7.0) {
          const clockDrag = Math.max(0.90, 1 - (Math.abs(teamSpread) - 7.0) * 0.012);
          stats.passYds = round1(stats.passYds * clockDrag);
          if (propMarket === 'Passing Yards') {
            adjustedMean = round1(adjustedMean * clockDrag);
          }
        } else if (pos === 'RB' && teamSpread <= -7.0) {
          const rushBoost = Math.min(1.06, 1 + (Math.abs(teamSpread) - 7.0) * 0.008);
          stats.rushYds = round1(stats.rushYds * rushBoost);
          if (propMarket === 'Rushing Yards') {
            adjustedMean = round1(adjustedMean * rushBoost);
          }
        }

        // Fix 7: Cold/wind outdoor passing drag
        if (!isDome && windMph >= 14 && (pos === 'QB' || pos === 'WR' || pos === 'TE')) {
          stats.passYds = round1(stats.passYds * 0.94);
          stats.recYds = round1(stats.recYds * 0.94);
          if (
            propMarket === 'Passing Yards' ||
            propMarket === 'Receiving Yards'
          ) {
            adjustedMean = round1(adjustedMean * 0.94);
          }
        }

        // Fix 8: Questionable injury uncertainty discount (-12%)
        if (injuryStatus === 'QUESTIONABLE') {
          stats.rushYds = round1(stats.rushYds * 0.88);
          stats.recYds = round1(stats.recYds * 0.88);
          stats.rec = round1(stats.rec * 0.88);
          stats.rushTds = round2(stats.rushTds * 0.88);
          stats.recTds = round2(stats.recTds * 0.88);
          adjustedMean = round1(adjustedMean * 0.88);
        }

        // Apply gentle fantasy efficiency calibration to match actual Week 14 empirical rate (-5%)
        stats.passYds = round1(stats.passYds * 0.96);
        stats.rushYds = round1(stats.rushYds * 0.95);
        stats.recYds = round1(stats.recYds * 0.95);
        stats.rec = round1(stats.rec * 0.96);
      }

      // Fix 1: Skewed mean-to-median prop conversion + 40% market-prior shrinkage for V3
      let propLineEstimate = adjustedMean;
      if (variant === 'v3') {
        const medianScalar = PROP_MEDIAN_RATIO[propMarket] ?? 0.92;
        const rawMedian = adjustedMean * medianScalar;
        propLineEstimate = round1(0.40 * bookLine + 0.60 * rawMedian);
      }

      const takeOver = propLineEstimate >= bookLine;
      const odds = takeOver ? overOdds : underOdds;
      const propProb = takeOver
        ? round4(1 - normalCdf(bookLine, propLineEstimate, modelStd))
        : round4(normalCdf(bookLine, propLineEstimate, modelStd));
      const impliedProb = americanToImpliedProb(odds);
      const propEdgePct = round1((propProb - impliedProb) * 100);

      // Fix 2 & Fix 8: Deadzone & Questionable-Tag Over hold
      let isPropPass = false;
      let passReason = '';
      if (variant === 'v3') {
        const minReqEdge = takeOver ? 3.0 : 2.0;
        if (injuryStatus === 'QUESTIONABLE' && takeOver) {
          isPropPass = true;
          passReason = 'PASS (Q-TAG HOLD)';
        } else if (propEdgePct < minReqEdge) {
          isPropPass = true;
          passReason = `PASS (${takeOver ? 'O' : 'U'} ${bookLine} < ${minReqEdge}% deadzone)`;
        }
      }

      const rawPick = `${takeOver ? 'OVER' : 'UNDER'} ${bookLine}`;
      const propKelly = isPropPass
        ? 0
        : computeQuarterKellyUnits(
            propProb,
            odds,
            variant === 'v1' ? 3.0 : 1.5
          );

      bets.push({
        betId: `${gameId}:PROP:${playerName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}:${propMarket.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        season: 2026,
        week: 15,
        gameId,
        kickoffIso: game.kickoffIso,
        category: 'PLAYER_PROP',
        market: propMarket,
        playerName,
        position: pos,
        team,
        opponent: opp,
        pick: isPropPass ? passReason : rawPick,
        sportsbookLine: bookLine,
        oddsAmerican: odds,
        modelProjection: propLineEstimate,
        modelStdDev: modelStd,
        modelProb: propProb,
        impliedProb,
        edgePct: propEdgePct,
        kellyUnits: propKelly,
        confidenceTier: isPropPass ? 'PASS' : tierFromEdge(propEdgePct),
        modelVersion,
        status: 'PENDING',
        closingLine: null,
        actualValue: null,
        outcome: null,
        profitUnits: null,
        clvPct: null,
        brierError: null,
        featureDrivers: {
          wrYprrWeight: 0.35,
          rbYacoWeight: 0.35,
          marketPriorShrinkage: 0.30,
        },
      });

      fantasy.push(
        buildFantasyFromStatLine(
          gameId,
          playerName,
          pos,
          team,
          opp,
          dkSal,
          fdSal,
          stats,
          modelStd,
          modelVersion
        )
      );
    }

    // Apply V2 & V3 4.5u same-game correlation exposure cap
    if (variant === 'v2' || variant === 'v3') {
      const capPerGame = variant === 'v3' ? 3.75 : 4.5;
      for (const g of schedule) {
        const gameBets = bets.filter(
          (b) => b.gameId === g.gameId && b.kellyUnits > 0
        );
        const totalU = gameBets.reduce((s, b) => s + b.kellyUnits, 0);
        if (totalU > capPerGame) {
          const factor = capPerGame / totalU;
          for (const gb of gameBets) {
            gb.kellyUnits = round2(gb.kellyUnits * factor);
          }
        }
      }
    }

    return {
      snapshotId: `week15-${variant}`,
      variant: variant === 'v1' ? 'V1_INITIAL' : 'V2_REANALYZED',
      label,
      lockedAtIso: generatedAtIso,
      methodologyNotes,
      schedule,
      bets,
      fantasy,
      scorecard: computeScorecardForWeek15(bets, fantasy),
    };
  };

  const v1 = buildVariantSnapshot(
    'v1',
    'v5.0.0-legacy-v1',
    'V1 Legacy Baseline (Pre-DC · Pre-W14 Fixes)',
    'Uncapped 3.0u Kelly, raw arithmetic prop mean vs line, narrow 9.8 total stdDev, optimistic TD priors.',
    schedV1
  );
  const v2 = buildVariantSnapshot(
    'v2',
    'v5.0.0-dc-v2',
    'V2 DC-Scheme + Correlation Cap (Week 14 Interim)',
    'Adds 2026 DC scheme resilience dampeners, empirical prop stdDevs, 1.5u prop cap, and 4.5u same-game correlation cap.',
    schedV2
  );
  const v3 = buildVariantSnapshot(
    'v3',
    'v5.1.0-w14-calibrated',
    'V3 Post-W14 Calibrated Champion (8 Structural Fixes)',
    'Applies 40% prop prior shrinkage, median-vs-mean prop conversion, deadzones (1.5% Spread / 1.8% Total / 2.5% ML / 3.0% Over / 2.0% Under), de-vigged heavy-spread ML anchoring, 13.6/13.8 stdDevs, -10% TD conservation, game-script coupling, wind drag, and Q-tag holds.',
    schedV3
  );

  // Build unified comparison rows
  const gameComparisons: Week15GameComparisonRow[] = schedV3.map((g3, idx) => {
    const g1 = schedV1[idx];
    const g2 = schedV2[idx];
    const findGameBet = (snap: AnalysisVariantSnapshot, mkt: string) =>
      snap.bets.find((b) => b.gameId === g3.gameId && b.market === mkt)!;

    const s1 = findGameBet(v1, 'Point Spread');
    const s2 = findGameBet(v2, 'Point Spread');
    const s3 = findGameBet(v3, 'Point Spread');
    const t1 = findGameBet(v1, 'Game Total');
    const t2 = findGameBet(v2, 'Game Total');
    const t3 = findGameBet(v3, 'Game Total');
    const m3 = findGameBet(v3, 'Moneyline');

    const gameSum = (snap: AnalysisVariantSnapshot) =>
      round2(
        snap.bets
          .filter((b) => b.gameId === g3.gameId)
          .reduce((s, b) => s + b.kellyUnits, 0)
      );

    const dcNote = V2_W15_DC_ADJUSTMENTS[g3.gameId]?.note || g3.trenchEdgeNote;

    return {
      gameId: g3.gameId,
      matchupLabel: `${g3.awayTeam} @ ${g3.homeTeam}`,
      slot: g3.slot,
      kickoffLabel: g3.kickoffLabel,
      weatherSummary: g3.weatherSummary,
      vegasSpreadHome: g3.vegasSpreadHome,
      vegasTotal: g3.vegasTotal,
      homeMoneyline: g3.homeMoneyline,
      awayMoneyline: g3.awayMoneyline,
      v1FairSpreadHome: g1.modelFairSpreadHome,
      v2FairSpreadHome: g2.modelFairSpreadHome,
      v3FairSpreadHome: g3.modelFairSpreadHome,
      v1FairTotal: g1.modelFairTotal,
      v2FairTotal: g2.modelFairTotal,
      v3FairTotal: g3.modelFairTotal,
      v1SpreadPick: s1.pick,
      v2SpreadPick: s2.pick,
      v3SpreadPick: s3.pick,
      v3SpreadKelly: s3.kellyUnits,
      v1TotalPick: t1.pick,
      v2TotalPick: t2.pick,
      v3TotalPick: t3.pick,
      v3TotalKelly: t3.kellyUnits,
      v3MlPick: m3.pick,
      v3MlKelly: m3.kellyUnits,
      v1TotalGameKelly: gameSum(v1),
      v2TotalGameKelly: gameSum(v2),
      v3TotalGameKelly: gameSum(v3),
      v3AdjustmentSummary: dcNote,
      status: g3.status,
      actualAwayScore: g3.actualAwayScore,
      actualHomeScore: g3.actualHomeScore,
    };
  });

  const playerComparisons: Week15PlayerComparisonRow[] = RAW_WEEK15_PLAYERS.map(
    (p, idx) => {
      const [gameId, playerName, pos, team, opp, injuryStatus, , , , propMarket, bookLine] = p;
      const g3 = schedV3.find((g) => g.gameId === gameId)!;
      const matchBet = (snap: AnalysisVariantSnapshot) =>
        snap.bets.find(
          (b) => b.gameId === gameId && b.playerName === playerName
        )!;
      const b1 = matchBet(v1);
      const b2 = matchBet(v2);
      const b3 = matchBet(v3);

      const f1 = v1.fantasy[idx];
      const f2 = v2.fantasy[idx];
      const f3 = v3.fantasy[idx];

      const tags: string[] = ['MEDIAN_SHRINK_60'];
      const teamSpread =
        team === g3.homeTeam ? g3.vegasSpreadHome : -g3.vegasSpreadHome;
      if (pos === 'RB' && teamSpread >= 3.5) tags.push('UNDERDOG_RB_DRAG');
      if (pos === 'QB' && teamSpread <= -7.0) tags.push('FAVORITE_QB_CLOCK');
      if (injuryStatus === 'QUESTIONABLE') tags.push('Q_TAG_12PCT_DISCOUNT');
      const windMph = RAW_WEEK15_GAMES.find((r) => r[0] === gameId)?.[9] ?? 0;
      if (!g3.isDome && windMph >= 14 && pos !== 'RB') tags.push('WIND_PASS_DRAG');

      return {
        gameId,
        matchupLabel: `${g3.awayTeam} @ ${g3.homeTeam}`,
        slot: g3.slot,
        playerName,
        position: pos,
        team,
        opponent: opp,
        injuryStatus,
        propMarket,
        bookLine,
        v1PropMean: b1.modelProjection,
        v1PropPick: b1.pick,
        v1PropKelly: b1.kellyUnits,
        v2PropMean: b2.modelProjection,
        v2PropPick: b2.pick,
        v2PropKelly: b2.kellyUnits,
        v3PropMedian: b3.modelProjection,
        v3PropPick: b3.pick,
        v3PropEdgePct: b3.edgePct,
        v3PropKelly: b3.kellyUnits,
        v1PprProj: f1.pprProj,
        v2PprProj: f2.pprProj,
        v3PprProj: f3.pprProj,
        halfPprProj: f3.halfPprProj,
        stdProj: f3.stdProj,
        tepProj: f3.tepProj,
        sixPtPassTdProj: f3.pass6Proj,
        dkSalary: f3.dkSalary,
        fdSalary: f3.fdSalary,
        v3DeltaFromV1Ppr: round1(f3.pprProj - f1.pprProj),
        v3AdjustmentTags: tags,
        actualPropValue: b3.actualValue,
        actualPpr: f3.actualPpr,
      };
    }
  );

  return {
    season: 2026,
    week: 15,
    generatedAtIso,
    structuralFixes: V3_STRUCTURAL_FIXES_CATALOG,
    models: { v1, v2, v3 },
    summaryByModel: {
      v1: summarizeModel('v1', v1),
      v2: summarizeModel('v2', v2),
      v3: summarizeModel('v3', v3),
    },
    gameComparisons,
    playerComparisons,
  };
}

function gradeSnapshotWeek15Game(
  snap: AnalysisVariantSnapshot,
  gameId: string,
  awayScore: number,
  homeScore: number,
  playerActuals?: Record<string, { actualPropValue?: number; actualPpr?: number }>
) {
  const game = snap.schedule.find((g) => g.gameId === gameId);
  if (!game) return;
  game.status = 'FINAL';
  game.actualAwayScore = awayScore;
  game.actualHomeScore = homeScore;

  const homeMargin = homeScore - awayScore;
  const totalPts = awayScore + homeScore;

  for (const bet of snap.bets.filter((b) => b.gameId === gameId)) {
    let actualVal = bet.modelProjection;
    let won = false;
    let pushed = false;

    if (bet.market === 'Point Spread') {
      actualVal = homeMargin;
      const pickedHome = bet.team === game.homeTeam;
      const diff = pickedHome
        ? homeMargin + game.vegasSpreadHome
        : -homeMargin - game.vegasSpreadHome;
      pushed = Math.abs(diff) < 0.001;
      won = diff > 0;
    } else if (bet.market === 'Game Total') {
      actualVal = totalPts;
      const isOver = bet.pick.includes('OVER');
      pushed = Math.abs(totalPts - game.vegasTotal) < 0.001;
      won = isOver ? totalPts > game.vegasTotal : totalPts < game.vegasTotal;
    } else if (bet.market === 'Moneyline') {
      actualVal = homeMargin;
      const pickedHome = bet.team === game.homeTeam;
      pushed = homeMargin === 0;
      won = pickedHome ? homeMargin > 0 : homeMargin < 0;
    } else if (bet.playerName) {
      const provided = playerActuals?.[bet.playerName]?.actualPropValue;
      if (provided === undefined) {
        // Zero-fabrication rule: leave player prop pending until verified boxscore actual arrives
        bet.status = 'PENDING';
        bet.actualValue = null;
        bet.outcome = null;
        bet.profitUnits = 0;
        bet.brierError = null;
        continue;
      }
      actualVal = provided;
      const isOver = bet.pick.includes('OVER');
      pushed = Math.abs(actualVal - bet.sportsbookLine) < 0.001;
      won = isOver ? actualVal > bet.sportsbookLine : actualVal < bet.sportsbookLine;
    }

    const decProfit =
      bet.oddsAmerican > 0 ? bet.oddsAmerican / 100 : 100 / Math.abs(bet.oddsAmerican);
    const profit =
      bet.kellyUnits <= 0 || pushed
        ? 0
        : won
          ? round2(bet.kellyUnits * decProfit)
          : round2(-bet.kellyUnits);
    const outcomeVal = pushed ? 0.5 : won ? 1 : 0;

    bet.status = 'GRADED';
    bet.actualValue = actualVal;
    bet.outcome = bet.kellyUnits <= 0 ? null : pushed ? 'PUSH' : won ? 'WIN' : 'LOSS';
    bet.profitUnits = profit;
    bet.brierError = round4(Math.pow(bet.modelProb - outcomeVal, 2));
  }

  for (const fp of snap.fantasy.filter((f) => f.gameId === gameId)) {
    const providedPpr = playerActuals?.[fp.playerName]?.actualPpr;
    if (providedPpr !== undefined) {
      fp.actualPpr = round1(providedPpr);
      fp.absErrorPpr = round1(Math.abs(providedPpr - fp.pprProj));
    }
  }

  snap.scorecard = computeScorecardForWeek15(snap.bets, snap.fantasy);
  snap.scorecard.gradedGamesCount = snap.schedule.filter(
    (g) => g.status === 'FINAL'
  ).length;
}

export interface VerifiedWeek15GameActual {
  gameId: string;
  awayScore: number;
  homeScore: number;
  completedDateLabel: string;
}

/**
 * Verified final scores for the 15 completed NFL Week 15 games (Dec 17–20, 2026).
 * Monday Night Football (2026_15_NE_KC, Dec 21) stays SCHEDULED until final whistle.
 */
export const VERIFIED_WEEK15_COMPLETED_ACTUALS: readonly VerifiedWeek15GameActual[] = [
  { gameId: '2026_15_SF_LAC', awayScore: 31, homeScore: 21, completedDateLabel: 'Thu Dec 17 · TNF' },
  { gameId: '2026_15_SEA_PHI', awayScore: 25, homeScore: 17, completedDateLabel: 'Sat Dec 19' },
  { gameId: '2026_15_CHI_BUF', awayScore: 28, homeScore: 34, completedDateLabel: 'Sat Dec 19' },
  { gameId: '2026_15_CIN_CAR', awayScore: 20, homeScore: 45, completedDateLabel: 'Sun Dec 20' },
  { gameId: '2026_15_NO_TB', awayScore: 32, homeScore: 20, completedDateLabel: 'Sun Dec 20' },
  { gameId: '2026_15_JAX_HOU', awayScore: 16, homeScore: 10, completedDateLabel: 'Sun Dec 20' },
  { gameId: '2026_15_IND_TEN', awayScore: 14, homeScore: 20, completedDateLabel: 'Sun Dec 20' },
  { gameId: '2026_15_BAL_PIT', awayScore: 13, homeScore: 13, completedDateLabel: 'Sun Dec 20 · OT Tie' },
  { gameId: '2026_15_CLE_NYG', awayScore: 13, homeScore: 21, completedDateLabel: 'Sun Dec 20' },
  { gameId: '2026_15_ATL_WAS', awayScore: 22, homeScore: 21, completedDateLabel: 'Sun Dec 20' },
  { gameId: '2026_15_MIA_GB', awayScore: 7, homeScore: 28, completedDateLabel: 'Sun Dec 20' },
  { gameId: '2026_15_NYJ_ARI', awayScore: 35, homeScore: 14, completedDateLabel: 'Sun Dec 20' },
  { gameId: '2026_15_DAL_LAR', awayScore: 23, homeScore: 30, completedDateLabel: 'Sun Dec 20' },
  { gameId: '2026_15_DEN_LV', awayScore: 31, homeScore: 30, completedDateLabel: 'Sun Dec 20' },
  { gameId: '2026_15_DET_MIN', awayScore: 27, homeScore: 24, completedDateLabel: 'Sun Dec 20 · SNF' },
] as const;

export function applyVerifiedWeek15CompletedScores(
  state: Week15MultiModelState
): Week15MultiModelState {
  for (const actual of VERIFIED_WEEK15_COMPLETED_ACTUALS) {
    const existing = state.gameComparisons.find((g) => g.gameId === actual.gameId);
    if (!existing || existing.status === 'FINAL') continue;
    gradeWeek15MultiModelGame(state, {
      gameId: actual.gameId,
      awayScore: actual.awayScore,
      homeScore: actual.homeScore,
    });
  }
  return state;
}

export const VERIFIED_WEEK15_MNF_ACTUAL: VerifiedWeek15GameActual = {
  gameId: '2026_15_NE_KC',
  awayScore: 23,
  homeScore: 20,
  completedDateLabel: 'Mon Dec 21 · MNF',
};

export function applyVerifiedWeek15MnfActual(
  state: Week15MultiModelState
): Week15MultiModelState {
  const existing = state.gameComparisons.find(
    (g) => g.gameId === VERIFIED_WEEK15_MNF_ACTUAL.gameId
  );
  if (!existing || existing.status === 'FINAL') return state;
  return gradeWeek15MultiModelGame(state, {
    gameId: VERIFIED_WEEK15_MNF_ACTUAL.gameId,
    awayScore: VERIFIED_WEEK15_MNF_ACTUAL.awayScore,
    homeScore: VERIFIED_WEEK15_MNF_ACTUAL.homeScore,
  });
}

export function gradeWeek15MultiModelGame(
  state: Week15MultiModelState,
  input: {
    gameId: string;
    awayScore: number;
    homeScore: number;
    playerActuals?: Record<string, { actualPropValue?: number; actualPpr?: number }>;
  }
): Week15MultiModelState {
  gradeSnapshotWeek15Game(
    state.models.v1,
    input.gameId,
    input.awayScore,
    input.homeScore,
    input.playerActuals
  );
  gradeSnapshotWeek15Game(
    state.models.v2,
    input.gameId,
    input.awayScore,
    input.homeScore,
    input.playerActuals
  );
  gradeSnapshotWeek15Game(
    state.models.v3,
    input.gameId,
    input.awayScore,
    input.homeScore,
    input.playerActuals
  );

  const gRow = state.gameComparisons.find((g) => g.gameId === input.gameId);
  if (gRow) {
    gRow.status = 'FINAL';
    gRow.actualAwayScore = input.awayScore;
    gRow.actualHomeScore = input.homeScore;
  }

  if (input.playerActuals) {
    for (const pRow of state.playerComparisons.filter(
      (p) => p.gameId === input.gameId
    )) {
      const act = input.playerActuals[pRow.playerName];
      if (act) {
        if (act.actualPropValue !== undefined) pRow.actualPropValue = act.actualPropValue;
        if (act.actualPpr !== undefined) pRow.actualPpr = act.actualPpr;
      }
    }
  }

  state.summaryByModel = {
    v1: summarizeModel('v1', state.models.v1),
    v2: summarizeModel('v2', state.models.v2),
    v3: summarizeModel('v3', state.models.v3),
  };

  return state;
}

function sanitizePublicPick(pick: string, kelly: number): string {
  if (kelly <= 0 || pick.startsWith('PASS')) {
    return 'No Play';
  }
  return pick;
}

export function buildPublicWeek15Slate(
  state: Week15MultiModelState
): PublicWeek15Slate {
  const games: PublicWeek15GameRow[] = state.gameComparisons.map((g) => ({
    gameId: g.gameId,
    matchupLabel: g.matchupLabel,
    slot: g.slot,
    kickoffLabel: g.kickoffLabel,
    weatherSummary: g.weatherSummary,
    vegasSpreadHome: g.vegasSpreadHome,
    vegasTotal: g.vegasTotal,
    homeMoneyline: g.homeMoneyline,
    awayMoneyline: g.awayMoneyline,
    fairSpreadHome: g.v3FairSpreadHome,
    fairTotal: g.v3FairTotal,
    spreadPick: sanitizePublicPick(g.v3SpreadPick, g.v3SpreadKelly),
    spreadKelly: g.v3SpreadKelly,
    totalPick: sanitizePublicPick(g.v3TotalPick, g.v3TotalKelly),
    totalKelly: g.v3TotalKelly,
    mlPick: sanitizePublicPick(g.v3MlPick, g.v3MlKelly),
    mlKelly: g.v3MlKelly,
    status: g.status,
    actualAwayScore: g.actualAwayScore,
    actualHomeScore: g.actualHomeScore,
  }));

  const players: PublicWeek15PlayerRow[] = state.playerComparisons.map((p) => ({
    gameId: p.gameId,
    matchupLabel: p.matchupLabel,
    slot: p.slot,
    playerName: p.playerName,
    position: p.position,
    team: p.team,
    opponent: p.opponent,
    injuryStatus: p.injuryStatus,
    propMarket: p.propMarket,
    bookLine: p.bookLine,
    projectedProp: p.v3PropMedian,
    propPick: sanitizePublicPick(p.v3PropPick, p.v3PropKelly),
    propEdgePct: p.v3PropKelly > 0 ? p.v3PropEdgePct : 0,
    propKelly: p.v3PropKelly,
    pprProj: p.v3PprProj,
    halfPprProj: p.halfPprProj,
    stdProj: p.stdProj,
    tepProj: p.tepProj,
    sixPtPassTdProj: p.sixPtPassTdProj,
    dkSalary: p.dkSalary,
    fdSalary: p.fdSalary,
    actualPropValue: p.actualPropValue,
    actualPpr: p.actualPpr,
  }));

  const activeGamePlays = games.reduce(
    (cnt, g) =>
      cnt +
      (g.spreadKelly > 0 ? 1 : 0) +
      (g.totalKelly > 0 ? 1 : 0) +
      (g.mlKelly > 0 ? 1 : 0),
    0
  );
  const activePropPlays = players.filter((p) => p.propKelly > 0).length;

  return {
    season: state.season,
    week: state.week,
    generatedAtIso: state.generatedAtIso,
    summary: {
      totalGames: games.length,
      activePlaysCount: activeGamePlays + activePropPlays,
      totalPlayers: players.length,
    },
    games,
    players,
  };
}
