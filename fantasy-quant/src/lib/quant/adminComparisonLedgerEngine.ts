import {
  americanToImpliedProb,
  computeQuarterKellyUnits,
  normalCdf,
} from './modelGovernanceEngine';
import type {
  FormulatedBetPrediction,
  MultiFormatFantasyProjection,
  PropMarket,
  WeekGameSchedule,
} from './nflSlateLedgerEngine';

export interface DefensiveSystemProfile {
  team: string;
  dcName: string;
  defEpaPerPlay: number;
  nflRank: number;
  blitzRatePct: number;
  disguiseIndex: number; // 0-100 post-snap disguise/rotation sophistication
  schemeTier: 'ELITE_SCHEME' | 'ABOVE_AVERAGE' | 'AVERAGE' | 'VULNERABLE';
  schemeInjuryDampener: number; // multiplier in [0.42, 0.95] attenuating single defender loss
  notes: string;
}

export const DEFENSIVE_SYSTEM_PROFILES: Record<string, DefensiveSystemProfile> = {
  MIN: {
    team: 'MIN',
    dcName: 'Brian Flores',
    defEpaPerPlay: -0.084,
    nflRank: 1,
    blitzRatePct: 61.4,
    disguiseIndex: 96,
    schemeTier: 'ELITE_SCHEME',
    schemeInjuryDampener: 0.42,
    notes: 'League-leading >60% blitz rate & mugged-gap post-snap disguise; system absorbs single absences and punishes backup QBs.',
  },
  KC: {
    team: 'KC',
    dcName: 'Steve Spagnuolo',
    defEpaPerPlay: -0.078,
    nflRank: 2,
    blitzRatePct: 36.8,
    disguiseIndex: 92,
    schemeTier: 'ELITE_SCHEME',
    schemeInjuryDampener: 0.45,
    notes: '2nd in defensive EPA; exotic DB creepers and situational pressure packages replace individual injuries cleanly.',
  },
  SEA: {
    team: 'SEA',
    dcName: 'Aden Durde / Mike Macdonald',
    defEpaPerPlay: -0.07,
    nflRank: 3,
    blitzRatePct: 31.5,
    disguiseIndex: 94,
    schemeTier: 'ELITE_SCHEME',
    schemeInjuryDampener: 0.45,
    notes: 'Simulated pressures & match-zone shell rotations (#3 EPA) mask missing perimeter corners.',
  },
  PIT: {
    team: 'PIT',
    dcName: 'Patrick Graham',
    defEpaPerPlay: -0.042,
    nflRank: 4,
    blitzRatePct: 34.2,
    disguiseIndex: 84,
    schemeTier: 'ELITE_SCHEME',
    schemeInjuryDampener: 0.55,
    notes: 'Top-6 defensive efficiency driven by disguised A-gap rushes and disciplined red-zone zone drops.',
  },
  CLE: {
    team: 'CLE',
    dcName: 'Mike Rutenberg',
    defEpaPerPlay: -0.029,
    nflRank: 5,
    blitzRatePct: 33.0,
    disguiseIndex: 78,
    schemeTier: 'ABOVE_AVERAGE',
    schemeInjuryDampener: 0.62,
    notes: 'Attacking front paired with sticky press-man; strong against short-notice backup QBs.',
  },
  GB: {
    team: 'GB',
    dcName: 'Jeff Hafley',
    defEpaPerPlay: -0.016,
    nflRank: 8,
    blitzRatePct: 28.5,
    disguiseIndex: 76,
    schemeTier: 'ABOVE_AVERAGE',
    schemeInjuryDampener: 0.65,
    notes: 'Sound vision-zone structure sitting inside top-10 defensive EPA.',
  },
  DEN: {
    team: 'DEN',
    dcName: 'Vance Joseph',
    defEpaPerPlay: -0.015,
    nflRank: 9,
    blitzRatePct: 38.9,
    disguiseIndex: 85,
    schemeTier: 'ABOVE_AVERAGE',
    schemeInjuryDampener: 0.58,
    notes: 'High-pressure zero/man-match system stresses struggling opposing OLs.',
  },
  SF: {
    team: 'SF',
    dcName: 'Nick Sorensen',
    defEpaPerPlay: -0.013,
    nflRank: 10,
    blitzRatePct: 25.4,
    disguiseIndex: 72,
    schemeTier: 'ABOVE_AVERAGE',
    schemeInjuryDampener: 0.68,
    notes: 'Wide-9 rush + disciplined zone underneath limits explosive YAC when healthy.',
  },
  BUF: {
    team: 'BUF',
    dcName: 'Bobby Babich',
    defEpaPerPlay: -0.019,
    nflRank: 7,
    blitzRatePct: 26.8,
    disguiseIndex: 80,
    schemeTier: 'ABOVE_AVERAGE',
    schemeInjuryDampener: 0.64,
    notes: 'Two-high disguise discipline constrains explosive throws; Rousseau edge loss mildly opens pass lane.',
  },
  HOU: {
    team: 'HOU',
    dcName: 'Matt Burke / DeMeco Ryans',
    defEpaPerPlay: -0.025,
    nflRank: 6,
    blitzRatePct: 30.2,
    disguiseIndex: 81,
    schemeTier: 'ABOVE_AVERAGE',
    schemeInjuryDampener: 0.60,
    notes: '4-man rush efficiency and tight match quarters make HOU front resilient.',
  },
  NE: {
    team: 'NE',
    dcName: 'DeMarcus Covington / Terrell Williams',
    defEpaPerPlay: -0.008,
    nflRank: 11,
    blitzRatePct: 29.4,
    disguiseIndex: 75,
    schemeTier: 'ABOVE_AVERAGE',
    schemeInjuryDampener: 0.68,
    notes: 'Structured red-zone defense keeps totals suppressed at home in cold Gillette conditions.',
  },
  DET: {
    team: 'DET',
    dcName: 'Kelvin Sheppard',
    defEpaPerPlay: -0.004,
    nflRank: 12,
    blitzRatePct: 34.8,
    disguiseIndex: 74,
    schemeTier: 'ABOVE_AVERAGE',
    schemeInjuryDampener: 0.70,
    notes: 'Heavy man/pressure rates indoors; relies on Hutchinson rush to force hurried throws.',
  },
  CHI: {
    team: 'CHI',
    dcName: 'Dennis Allen',
    defEpaPerPlay: -0.011,
    nflRank: 13,
    blitzRatePct: 31.1,
    disguiseIndex: 79,
    schemeTier: 'ABOVE_AVERAGE',
    schemeInjuryDampener: 0.66,
    notes: 'Disguised Cover-1 / pressure looks overwhelm depleted offenses like MIA.',
  },
  NYJ: {
    team: 'NYJ',
    dcName: 'Steve Wilks',
    defEpaPerPlay: 0.004,
    nflRank: 14,
    blitzRatePct: 27.9,
    disguiseIndex: 71,
    schemeTier: 'AVERAGE',
    schemeInjuryDampener: 0.75,
    notes: 'Balanced split-safety structure with solid corner depth.',
  },
  IND: {
    team: 'IND',
    dcName: 'Lou Anarumo',
    defEpaPerPlay: 0.009,
    nflRank: 15,
    blitzRatePct: 28.4,
    disguiseIndex: 77,
    schemeTier: 'AVERAGE',
    schemeInjuryDampener: 0.72,
    notes: 'Game-plan specific bracket disguises; losing Arden Key reduces 4-man edge juice.',
  },
  TB: {
    team: 'TB',
    dcName: 'Todd Bowles',
    defEpaPerPlay: 0.015,
    nflRank: 16,
    blitzRatePct: 37.5,
    disguiseIndex: 82,
    schemeTier: 'AVERAGE',
    schemeInjuryDampener: 0.70,
    notes: 'High blitz fire-zone system, though S Antoine Winfield Jr. OUT significantly hurts versatility.',
  },
  LAR: {
    team: 'LAR',
    dcName: 'Chris Shula',
    defEpaPerPlay: 0.021,
    nflRank: 17,
    blitzRatePct: 26.2,
    disguiseIndex: 73,
    schemeTier: 'AVERAGE',
    schemeInjuryDampener: 0.76,
    notes: 'Young front leans heavily on Myles Garrett health (Q hamstring/knee).',
  },
  BAL: {
    team: 'BAL',
    dcName: 'Anthony Weaver',
    defEpaPerPlay: 0.035,
    nflRank: 18,
    blitzRatePct: 29.1,
    disguiseIndex: 64,
    schemeTier: 'AVERAGE',
    schemeInjuryDampener: 0.85,
    notes: 'Transition unit (#20 EPA) with higher sensitivity to EDGE Trey Hendrickson absence.',
  },
  WAS: {
    team: 'WAS',
    dcName: 'Joe Whitt Jr.',
    defEpaPerPlay: 0.028,
    nflRank: 19,
    blitzRatePct: 30.8,
    disguiseIndex: 67,
    schemeTier: 'AVERAGE',
    schemeInjuryDampener: 0.82,
    notes: 'Aggressive underneath but vulnerable to vertical shots if rush stalls.',
  },
  ATL: {
    team: 'ATL',
    dcName: 'Jeff Ulbrich',
    defEpaPerPlay: 0.038,
    nflRank: 20,
    blitzRatePct: 24.5,
    disguiseIndex: 66,
    schemeTier: 'AVERAGE',
    schemeInjuryDampener: 0.84,
    notes: 'Zone-heavy bend-don’t-break front reliant on Bates range.',
  },
  CAR: {
    team: 'CAR',
    dcName: 'Ejiro Evero',
    defEpaPerPlay: 0.041,
    nflRank: 21,
    blitzRatePct: 26.1,
    disguiseIndex: 70,
    schemeTier: 'AVERAGE',
    schemeInjuryDampener: 0.80,
    notes: 'Fangio-tree 3-4 principles fare far better vs backup QBs (Spencer Rattler).',
  },
  LV: {
    team: 'LV',
    dcName: 'Patrick Graham / Gus Bradley Staff',
    defEpaPerPlay: 0.044,
    nflRank: 22,
    blitzRatePct: 25.0,
    disguiseIndex: 63,
    schemeTier: 'AVERAGE',
    schemeInjuryDampener: 0.85,
    notes: 'Cover-3 shell anchored by Maxx Crosby rush.',
  },
  LAC: {
    team: 'LAC',
    dcName: "Chris O'Leary",
    defEpaPerPlay: 0.058,
    nflRank: 23,
    blitzRatePct: 24.8,
    disguiseIndex: 58,
    schemeTier: 'VULNERABLE',
    schemeInjuryDampener: 0.90,
    notes: '1st-year DC (#25 EPA) with growing pains; LB Daiyan Henley OUT opens middle seams for TE Brock Bowers.',
  },
  PHI: {
    team: 'PHI',
    dcName: 'Vic Fangio',
    defEpaPerPlay: 0.064,
    nflRank: 24,
    blitzRatePct: 22.6,
    disguiseIndex: 82,
    schemeTier: 'VULNERABLE',
    schemeInjuryDampener: 0.72,
    notes: 'Fangio simulated pressures dampen single injuries, but losing 3 CBs (Woolen/Ringo/Jones) + LB Trotter stretches shell depth.',
  },
  CIN: {
    team: 'CIN',
    dcName: 'Al Golden',
    defEpaPerPlay: 0.052,
    nflRank: 25,
    blitzRatePct: 27.4,
    disguiseIndex: 62,
    schemeTier: 'VULNERABLE',
    schemeInjuryDampener: 0.88,
    notes: 'Explosive-play risk against top QBs; depends on shootout pace support.',
  },
  MIA: {
    team: 'MIA',
    dcName: 'Anthony Weaver / Joe Barry Staff',
    defEpaPerPlay: 0.068,
    nflRank: 26,
    blitzRatePct: 28.0,
    disguiseIndex: 60,
    schemeTier: 'VULNERABLE',
    schemeInjuryDampener: 0.90,
    notes: 'Secondary injuries and short fields keep MIA defense vulnerable.',
  },
  NO: {
    team: 'NO',
    dcName: 'Brandon Staley',
    defEpaPerPlay: 0.071,
    nflRank: 27,
    blitzRatePct: 23.8,
    disguiseIndex: 65,
    schemeTier: 'VULNERABLE',
    schemeInjuryDampener: 0.88,
    notes: 'CB Martin Emerson OUT leaves outside leverage exposed.',
  },
  TEN: {
    team: 'TEN',
    dcName: 'Dennard Wilson',
    defEpaPerPlay: 0.079,
    nflRank: 28,
    blitzRatePct: 29.6,
    disguiseIndex: 61,
    schemeTier: 'VULNERABLE',
    schemeInjuryDampener: 0.92,
    notes: 'Bottom-3 EPA defense; struggles indoors against fast play-action.',
  },
  NYG: {
    team: 'NYG',
    dcName: 'Shane Bowen',
    defEpaPerPlay: 0.082,
    nflRank: 29,
    blitzRatePct: 24.1,
    disguiseIndex: 59,
    schemeTier: 'VULNERABLE',
    schemeInjuryDampener: 0.92,
    notes: 'Secondary thinned (Black/Hood Q) against Darnold + JSN.',
  },
  JAX: {
    team: 'JAX',
    dcName: 'Anthony Campanile',
    defEpaPerPlay: 0.088,
    nflRank: 30,
    blitzRatePct: 25.5,
    disguiseIndex: 57,
    schemeTier: 'VULNERABLE',
    schemeInjuryDampener: 0.94,
    notes: 'Zone coverage efficiency issues make intermediate TE/slot targets profitable.',
  },
  DAL: {
    team: 'DAL',
    dcName: 'Christian Parker / Mike Pettine (Play-Caller)',
    defEpaPerPlay: 0.086,
    nflRank: 31,
    blitzRatePct: 26.4,
    disguiseIndex: 56,
    schemeTier: 'VULNERABLE',
    schemeInjuryDampener: 0.94,
    notes: 'Bottom-tier 2026 defense after mid-season play-calling switch from Christian Parker to Mike Pettine; generous in dome shootouts.',
  },
  ARI: {
    team: 'ARI',
    dcName: 'Teryl Austin (Interim DC)',
    defEpaPerPlay: 0.091,
    nflRank: 32,
    blitzRatePct: 24.9,
    disguiseIndex: 55,
    schemeTier: 'VULNERABLE',
    schemeInjuryDampener: 0.94,
    notes: 'Bottom-tier points-allowed unit after late-November DC change from Nick Rallis to interim DC Teryl Austin.',
  },
};

export function getDefensiveSystemProfile(team: string): DefensiveSystemProfile {
  return (
    DEFENSIVE_SYSTEM_PROFILES[team] || {
      team,
      dcName: `${team} Defensive Staff`,
      defEpaPerPlay: 0.0,
      nflRank: 16,
      blitzRatePct: 28.0,
      disguiseIndex: 70,
      schemeTier: 'AVERAGE',
      schemeInjuryDampener: 0.78,
      notes: 'Default league-average defensive profile.',
    }
  );
}

export function computeDcBackupQbPenalty(
  defenseTeam: string,
  isBackupQb: boolean,
  isShortWeek: boolean
): {
  passYdsDelta: number;
  pprDelta: number;
  intProbLiftPct: number;
  rationale: string;
} {
  const dc = getDefensiveSystemProfile(defenseTeam);
  if (!isBackupQb) {
    return {
      passYdsDelta: 0,
      pprDelta: 0,
      intProbLiftPct: 0,
      rationale: `${defenseTeam} DC ${dc.dcName} (#${dc.nflRank} EPA): standard starter baseline.`,
    };
  }
  const blitzFactor = dc.blitzRatePct >= 35 ? 1.35 : dc.blitzRatePct >= 30 ? 1.1 : 0.85;
  const disguiseFactor = dc.disguiseIndex >= 85 ? 1.3 : dc.disguiseIndex >= 75 ? 1.05 : 0.8;
  const shortWeekFactor = isShortWeek ? 1.2 : 1.0;
  const schemeStrength = dc.nflRank <= 10 ? 1.2 : dc.nflRank <= 16 ? 1.0 : 0.75;

  const passYdsDelta = round1(-14.0 * blitzFactor * disguiseFactor * shortWeekFactor * schemeStrength);
  const pprDelta = round1(passYdsDelta * 0.09);
  const intProbLiftPct = round1(12.0 * blitzFactor * disguiseFactor * shortWeekFactor);

  return {
    passYdsDelta,
    pprDelta,
    intProbLiftPct,
    rationale: `Backup QB${isShortWeek ? ' on short week' : ''} vs ${defenseTeam} DC ${dc.dcName} (#${dc.nflRank} EPA, ${dc.blitzRatePct}% blitz, ${dc.disguiseIndex}/100 disguise): ${passYdsDelta} pass yds, +${intProbLiftPct}% INT risk.`,
  };
}

// Empirical single-game NFL standard deviations replacing overly narrow V1 sigmas
export const EMPIRICAL_PROP_STD_DEV: Record<PropMarket, number> = {
  'Passing Yards': 56.0,
  'Passing TDs': 1.05,
  'Pass Completions': 5.2,
  'Rushing Yards': 26.5,
  'Rush + Rec Yards': 31.0,
  'Receiving Yards': 31.5,
  Receptions: 2.2,
  'Anytime TD': 0.48,
};

interface WeekendGameReanalysisSpec {
  vegasSpreadHomeOverride?: number;
  vegasTotalOverride?: number;
  homeMlOverride?: number;
  awayMlOverride?: number;
  fairSpreadDelta: number;
  fairTotalDelta: number;
  rationale: string;
  keyChanges: string[];
  playerPropDeltas?: Record<string, { meanDelta: number; rushDelta?: number; passDelta?: number; recYdsDelta?: number; recDelta?: number }>;
}

export const V2_WEEKEND_GAME_ADJUSTMENTS: Record<string, WeekendGameReanalysisSpec> = {
  '2026_14_MIN_NE': {
    fairSpreadDelta: 0.9,
    fairTotalDelta: -5.0,
    rationale: 'TNF Recalibration (DC Brian Flores #1 MIN >60% blitz + 0.42 scheme dampener vs backup Tommy DeVito without WR1 A.J. Brown, plus Aaron Jones/Jordan Mason timeshare).',
    keyChanges: [
      'Flores DC dampener cuts DeVito injury bump by 58% + adds backup-QB disguise penalty (-26 pass yds)',
      'Cold TNF (39°F) + backup QB drops fair total 41.2 -> 36.2 (flips game total to UNDER 39.5)',
      'Aaron Jones downgraded -13 rush yds for Jordan Mason committee share',
    ],
    playerPropDeltas: {
      'Tommy DeVito': { meanDelta: -29.0, passDelta: -29 },
      'Aaron Jones': { meanDelta: -14.5, rushDelta: -15 },
      'Justin Jefferson': { meanDelta: -6.0, recYdsDelta: -6 },
    },
  },
  '2026_14_ATL_CLE': {
    fairSpreadDelta: -1.1,
    fairTotalDelta: -2.2,
    rationale: 'CLE RB1 Quinshon Judkins OUT (concussion) + DC Mike Rutenberg #9 CLE defense (33% blitz) pressures backup Andy Dalton on Lake Erie.',
    keyChanges: [
      'CLE RB1 Quinshon Judkins ruled OUT Friday -> lowers total to 32.9',
      'Mike Rutenberg #9 defense (0.62 dampener) suppresses Andy Dalton passing ceiling (-16 yds)',
      'Bijan Robinson trimmed -8 combo yds vs stacked CLE box with Penix OUT',
    ],
    playerPropDeltas: {
      'Andy Dalton': { meanDelta: -16.0, passDelta: -16 },
      'Bijan Robinson': { meanDelta: -8.0, rushDelta: -6, recYdsDelta: -2 },
      'Jerry Jeudy': { meanDelta: -0.3, recDelta: -0.3, recYdsDelta: -4 },
    },
  },
  '2026_14_CHI_MIA': {
    fairSpreadDelta: 1.1,
    fairTotalDelta: -1.8,
    rationale: 'MIA QB Malik Willis OUT + RB Ollie Gordon II & OT Austin Jackson Doubtful; CHI TE Colston Loveland OUT & RB D\'Andre Swift Questionable (knee).',
    keyChanges: [
      'MIA depleted offense faces Dennis Allen disguised #15 CHI defense',
      'CHI RB D\'Andre Swift Q (knee) trimmed -9 rush yds toward Kyle Monangai split',
      'Jaylen Wright gains +4 rush yds solo MIA early-down share behind weakened OL',
    ],
    playerPropDeltas: {
      "D'Andre Swift": { meanDelta: -9.0, rushDelta: -9 },
      'Jaylen Wright': { meanDelta: 4.0, rushDelta: 4 },
    },
  },
  '2026_14_DEN_NYJ': {
    fairSpreadDelta: 0.7,
    fairTotalDelta: -1.4,
    rationale: 'DEN DC Vance Joseph (#11 EPA, 38.9% blitz, 85 disguise) faces NYJ missing OL Blake Freeland + OL Anez Cooper Questionable.',
    keyChanges: [
      'Vance Joseph blitz rate compresses NYJ dropback window in 13 mph MetLife wind',
      'Breece Hall trimmed -5 rush yds with DEN stacking box against NYJ',
    ],
    playerPropDeltas: {
      'Breece Hall': { meanDelta: -5.0, rushDelta: -5 },
    },
  },
  '2026_14_HOU_WAS': {
    fairSpreadDelta: -1.2,
    fairTotalDelta: -0.9,
    rationale: 'WAS QB Jayden Daniels upgraded ACTIVE (full Thu/Fri); WRs Luke McCaffrey & Antonio Williams OUT; HOU OTs Trent Brown + Aireontae Ersery both OUT.',
    keyChanges: [
      'Dual HOU OT absences (Brown + Ersery OUT) clip C.J. Stroud -14 pass yds & shift spread toward WAS',
      'Jayden Daniels upgraded Full/Active (+6 rush yds upside) against #7 HOU front',
    ],
    playerPropDeltas: {
      'C.J. Stroud': { meanDelta: -14.0, passDelta: -14 },
      'Jayden Daniels': { meanDelta: 6.0, rushDelta: 6 },
      'Nico Collins': { meanDelta: -5.0, recYdsDelta: -5 },
    },
  },
  '2026_14_IND_PHI': {
    vegasSpreadHomeOverride: -2.5,
    vegasTotalOverride: 42.5,
    homeMlOverride: -153,
    awayMlOverride: 128,
    fairSpreadDelta: 0.8,
    fairTotalDelta: 1.2,
    rationale: 'Line moved PHI -2.5 / 42.5. Saquon Barkley CLEARED; PHI missing 3 CBs (Woolen/Ringo/Jones) + TE Dallas Goedert + LB Trotter Jr. vs Fangio 0.72 dampener; IND DE Arden Key OUT.',
    keyChanges: [
      'Vegas moved IND @ PHI to PHI -2.5 & Total 42.5',
      'PHI Goedert OUT funnels +5 rec yds target share to DeVonta Smith (expected active Q)',
      'IND Arden Key OUT + Barkley full clearance lifts PHI run efficiency (+6 Barkley yds)',
    ],
    playerPropDeltas: {
      'Saquon Barkley': { meanDelta: 6.0, rushDelta: 6 },
      'DeVonta Smith': { meanDelta: 5.0, recYdsDelta: 5 },
      'Jonathan Taylor': { meanDelta: 6.0, rushDelta: 6 },
    },
  },
  '2026_14_KC_CIN': {
    vegasSpreadHomeOverride: 2.5,
    vegasTotalOverride: 48.5,
    homeMlOverride: 122,
    awayMlOverride: -144,
    fairSpreadDelta: 0.6,
    fairTotalDelta: -1.6,
    rationale: 'Total steamed to 48.5. CIN WR Tee Higgins cleared ACTIVE (Full Fri); DC Steve Spagnuolo #2 KC defense (-0.078 EPA, 0.45 dampener) caps ceiling.',
    keyChanges: [
      'Total moved up 48.0 -> 48.5; Higgins active pulls CIN side closer',
      'Spagnuolo #2 KC scheme drops Joe Burrow -11 pass yds & trims Chase target spike (-6 yds)',
    ],
    playerPropDeltas: {
      'Joe Burrow': { meanDelta: -11.0, passDelta: -11 },
      "Ja'Marr Chase": { meanDelta: -6.0, recYdsDelta: -6 },
    },
  },
  '2026_14_NO_CAR': {
    fairSpreadDelta: -1.1,
    fairTotalDelta: -1.9,
    rationale: 'NO QB Tyler Shough & WR Barion Brown + RB CJ Donaldson + CB Martin Emerson all OUT; CAR LT Ikem Ekwonu & OLB Patrick Jones OUT.',
    keyChanges: [
      'NO backup Spencer Rattler vs Evero 3-4 shell lowers NO scoring floor',
      'CAR LT Ikem Ekwonu OUT trims Chuba Hubbard -4 rush yds',
    ],
    playerPropDeltas: {
      'Chuba Hubbard': { meanDelta: -4.0, rushDelta: -4 },
      'Alvin Kamara': { meanDelta: -0.4, recDelta: -0.4, recYdsDelta: -3 },
    },
  },
  '2026_14_TB_BAL': {
    vegasSpreadHomeOverride: -2.5,
    vegasTotalOverride: 43.5,
    homeMlOverride: -134,
    awayMlOverride: 114,
    fairSpreadDelta: 0.9,
    fairTotalDelta: -2.4,
    rationale: 'TB S Antoine Winfield Jr. OUT; BAL OLB Trey Hendrickson OUT & WR Rashod Bateman DOUBTFUL with Jacoby Brissett starting for IR Lamar Jackson.',
    keyChanges: [
      'Brissett QB1 + WR Bateman Doubtful lowers BAL passing ceiling (-2.4 game total, -5 Zay Flowers yds)',
      'TB Winfield OUT boosts Derrick Henry interior run finish (+5 yds)',
    ],
    playerPropDeltas: {
      'Zay Flowers': { meanDelta: -5.0, recYdsDelta: -5 },
      'Derrick Henry': { meanDelta: 5.0, rushDelta: 5 },
      'Baker Mayfield': { meanDelta: -8.0, passDelta: -8 },
    },
  },
  '2026_14_TEN_DET': {
    fairSpreadDelta: 1.2,
    fairTotalDelta: -2.6,
    rationale: 'DET LT Penei Sewell OUT (6 wks); RB Jahmyr Gibbs Questionable (low ankle) creates snap-split downside risk; TEN CB Flott & DT Jeffery Simmons active.',
    keyChanges: [
      'Sewell OUT + Gibbs Q ankle trims fair total 56.8 -> 54.2 & shifts fair spread toward TEN cover',
      'Gibbs (-11 rush+rec yds) and Goff (-14 pass yds) discounted for LT replacement & ankle split',
    ],
    playerPropDeltas: {
      'Jared Goff': { meanDelta: -14.0, passDelta: -14 },
      'Jahmyr Gibbs': { meanDelta: -11.0, rushDelta: -8, recYdsDelta: -3 },
      'Amon-Ra St. Brown': { meanDelta: -0.5, recDelta: -0.5, recYdsDelta: -5 },
    },
  },
  '2026_14_LAC_LV': {
    fairSpreadDelta: 0.5,
    fairTotalDelta: 1.1,
    rationale: 'LAC LB Daiyan Henley OUT & Chris O\'Leary #25 defense (0.90 dampener); LV TE Brock Bowers Q (expected active off bye) exploits middle seams.',
    keyChanges: [
      'Henley OUT in #25 LAC scheme gives Brock Bowers +4 rec yds middle seam upgrade',
      'Ashton Jeanty trimmed mildly vs LAC light box priority',
    ],
    playerPropDeltas: {
      'Brock Bowers': { meanDelta: 4.0, recYdsDelta: 4 },
      'Justin Herbert': { meanDelta: 4.0, passDelta: 4 },
    },
  },
  '2026_14_LAR_SF': {
    vegasSpreadHomeOverride: -6.0,
    vegasTotalOverride: 46.5,
    homeMlOverride: -275,
    awayMlOverride: 220,
    fairSpreadDelta: -1.4,
    fairTotalDelta: -2.8,
    rationale: 'Line SF -6.0 / 46.5. LAR WRs Puka Nacua IR & Davante Adams OUT, LB Omar Speights OUT, DE Myles Garrett Q; SF Deebo/Evans/Puni Questionable.',
    keyChanges: [
      'With Nacua IR + Adams OUT, LAR passing efficiency drops sharply (-2.8 fair total, SF fair -6.6)',
      'Blake Corum (+4 rush yds) absorbs lean workload with Kyren Williams managing toe',
    ],
    playerPropDeltas: {
      'Blake Corum': { meanDelta: 4.0, rushDelta: 4 },
      'George Kittle': { meanDelta: -4.0, recYdsDelta: -4 },
    },
  },
  '2026_14_NYG_SEA': {
    fairSpreadDelta: 0.4,
    fairTotalDelta: -1.7,
    rationale: 'SEA OT Abraham Lucas OUT & DT Jarran Reed Doubtful, but Aden Durde / Mike Macdonald #3 SEA defense (0.45 dampener, 94 disguise) locks down NYG; Skattebo active.',
    keyChanges: [
      'SEA #3 defense disguises compress Malik Nabers (-10 rec yds) despite NYG CB injury notes',
      'SEA OT Lucas OUT trims total slightly 42.4 -> 40.7',
    ],
    playerPropDeltas: {
      'Malik Nabers': { meanDelta: -10.0, recYdsDelta: -10 },
      'Jaxon Smith-Njigba': { meanDelta: -5.0, recYdsDelta: -5 },
    },
  },
  '2026_14_BUF_GB': {
    vegasSpreadHomeOverride: 2.5,
    vegasTotalOverride: 50.5,
    homeMlOverride: 120,
    awayMlOverride: -145,
    fairSpreadDelta: -0.9,
    fairTotalDelta: -1.6,
    rationale: 'Total steamed to 50.5. BUF OLB Greg Rousseau OUT; GB Jeff Hafley #10 defense (0.65 dampener) faces 3 GB interior OL Questionable + RB Josh Jacobs Q (finger/ankle).',
    keyChanges: [
      '3 GB interior OL Q + Jacobs Q trims Josh Jacobs -9 rush yds in 29°F Lambeau chill',
      'Hafley #10 defense + cold wind trims total below inflated 50.5 book steam',
    ],
    playerPropDeltas: {
      'Josh Jacobs': { meanDelta: -9.0, rushDelta: -9 },
      'Jordan Love': { meanDelta: -0.15, passDelta: -10 },
    },
  },
  '2026_14_PIT_JAX': {
    fairSpreadDelta: 1.1,
    fairTotalDelta: -1.9,
    rationale: 'Sat Dec 12 final: PIT CB Echols & OLB Sawyer OUT vs #6 DC Patrick Graham (0.55 dampener); JAX WR Parker Washington OUT & RB Tuten Q.',
    keyChanges: [
      'Graham #6 PIT defense (0.55 dampener) suppresses Trevor Lawrence (-15 pass yds) & BTJ (-7 rec yds)',
      'Pat Freiermuth middle-hook edge remains playable under tighter 1.5u prop cap',
    ],
    playerPropDeltas: {
      'Trevor Lawrence': { meanDelta: -15.0, passDelta: -15 },
      'Brian Thomas Jr.': { meanDelta: -7.0, recYdsDelta: -7 },
      'Pat Freiermuth': { meanDelta: -0.4, recDelta: -0.4, recYdsDelta: -4 },
    },
  },
};

export interface SnapshotScorecard {
  gradedGamesCount: number;
  totalBetsGraded: number;
  wins: number;
  losses: number;
  pushes: number;
  flatUnitsPnl: number;
  kellyRiskedUnits: number;
  kellyUnitsPnl: number;
  kellyRoiPct: number;
  avgBrierScore: number;
  fantasyPlayersGraded: number;
  fantasyMaePpr: number;
}

export interface AnalysisVariantSnapshot {
  snapshotId: string;
  variant: 'V1_INITIAL' | 'V2_REANALYZED';
  label: string;
  lockedAtIso: string;
  methodologyNotes: string;
  schedule: WeekGameSchedule[];
  bets: FormulatedBetPrediction[];
  fantasy: MultiFormatFantasyProjection[];
  scorecard: SnapshotScorecard;
}

export type TakeawayCategory =
  | 'MODEL_WEIGHT_PROMOTION'
  | 'FEATURE_PREDICTABILITY_ROI'
  | 'BLIND_WALKFORWARD_VALIDATION'
  | 'DC_SCHEME_RESILIENCE'
  | 'PROP_VARIANCE_CALIBRATION'
  | 'PORTFOLIO_CORRELATION'
  | 'RB_TIMESHARE_USAGE'
  | 'INJURY_DATA_INTEGRITY'
  | 'V1_VS_V2_POSTGAME_AUDIT'
  | 'GAME_ENVIRONMENT';

export type TakeawayDomainGroup =
  | 'DATA_PIPELINE'
  | 'FEATURE_WEIGHTS'
  | 'CALIBRATION_MATH'
  | 'PORTFOLIO_RISK'
  | 'POSTGAME_AUDIT';

export type TakeawayChangeStage =
  | 'W3_COOLDOWN_GUARD'
  | 'W5_TRENCH_V4_9'
  | 'W7_OVERFIT_GUARD'
  | 'W10_GOV_V5_0'
  | 'W13_BLIND_REPLAY'
  | 'W14_PREKICK_OPS'
  | 'W14_TNF_POSTGAME_V2';

export interface PredictabilityDelta {
  brierDelta?: number;
  clvDeltaPct?: number;
  maeDeltaPpr?: number;
  summary: string;
}

export interface ProfitabilityDelta {
  roiDeltaPct?: number;
  unitsSavedOrGained?: number;
  summary: string;
}

export type TakeawaySeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'INFO';
export type TakeawayStatus = 'OPEN' | 'TESTING' | 'ADOPTED_IN_MODEL' | 'ARCHIVED';

export interface RunningTakeawayEntry {
  takeawayId: string;
  season: number;
  week: number;
  gameId: string | null;
  domainGroup: TakeawayDomainGroup;
  category: TakeawayCategory;
  changeCommitStage: TakeawayChangeStage;
  severity: TakeawaySeverity;
  title: string;
  observation: string;
  rootCause: string;
  quantEvidence: string;
  actionRule: string;
  v1VsV2Verdict: string;
  tags: string[];
  affectedFeatures: string[];
  affectedModules: string[];
  predictabilityDelta: PredictabilityDelta;
  profitabilityDelta: ProfitabilityDelta;
  status: TakeawayStatus;
  createdBy: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface TakeawaySearchQuery {
  q?: string;
  domainGroup?: TakeawayDomainGroup | 'ALL';
  category?: TakeawayCategory | 'ALL';
  severity?: TakeawaySeverity | 'ALL';
  status?: TakeawayStatus | 'ALL';
  stage?: TakeawayChangeStage | 'ALL';
  sortBy?: 'RELEVANCE_THEN_RECENCY' | 'RECENCY' | 'SEVERITY' | 'ROI_IMPACT';
}

export interface TakeawaySearchHit extends RunningTakeawayEntry {
  searchScore: number;
  matchedFields: string[];
}

export interface TakeawaySearchResult {
  entries: TakeawaySearchHit[];
  totalMatched: number;
  facets: {
    byDomainGroup: Record<string, number>;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
    bySeverity: Record<string, number>;
    topTags: Array<{ tag: string; count: number }>;
    topFeatures: Array<{ feature: string; count: number }>;
  };
}

export interface GameV1VsV2SummaryRow {
  gameId: string;
  matchupLabel: string;
  slot: WeekGameSchedule['slot'];
  awayDc: string;
  homeDc: string;
  status: WeekGameSchedule['status'];
  actualAwayScore?: number;
  actualHomeScore?: number;
  v1FairSpreadHome: number;
  v2FairSpreadHome: number;
  v1FairTotal: number;
  v2FairTotal: number;
  v1KellyUnitsRisked: number;
  v2KellyUnitsRisked: number;
  v1KellyPnl: number | null;
  v2KellyPnl: number | null;
  v1AvgBrier: number | null;
  v2AvgBrier: number | null;
  v1FantasyMae: number | null;
  v2FantasyMae: number | null;
  v1VsV2Winner: 'V2_OUTPERFORMED' | 'V1_OUTPERFORMED' | 'TIE' | 'PENDING';
  keyV2Changes: string[];
  v2Rationale: string;
}

export interface AdminAnalysisLedgerState {
  season: number;
  week: number;
  v1Snapshot: AnalysisVariantSnapshot;
  v2Snapshot: AnalysisVariantSnapshot;
  gameComparisons: GameV1VsV2SummaryRow[];
  runningTakeaways: RunningTakeawayEntry[];
  lastUpdatedAtIso: string;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}
function round2(v: number): number {
  return Math.round(v * 100) / 100;
}
function round4(v: number): number {
  return Math.round(v * 10000) / 10000;
}

function tierFromV2Edge(edgePct: number): FormulatedBetPrediction['confidenceTier'] {
  if (edgePct >= 4.5) return 'ELITE';
  if (edgePct >= 2.4) return 'STRONG';
  if (edgePct >= 0.8) return 'LEAN';
  return 'PASS';
}

function scorePprFromStats(s: MultiFormatFantasyProjection['statLine']): number {
  const passPts = s.passYds * 0.04 + s.passTds * 4 - s.ints * 2;
  const rushPts = s.rushYds * 0.1 + s.rushTds * 6;
  const recPts = s.rec * 1.0 + s.recYds * 0.1 + s.recTds * 6;
  return round1(passPts + rushPts + recPts);
}

function buildV2Snapshot(
  v1Schedule: WeekGameSchedule[],
  v1Bets: FormulatedBetPrediction[],
  v1Fantasy: MultiFormatFantasyProjection[]
): AnalysisVariantSnapshot {
  const schedule = structuredClone(v1Schedule);
  const fantasy = structuredClone(v1Fantasy);
  const rawBets = structuredClone(v1Bets);

  // 1. Update schedules with Saturday Dec 12 line moves + DC/injury reanalysis deltas
  const schedMap = new Map<string, WeekGameSchedule>();
  for (const g of schedule) {
    const spec = V2_WEEKEND_GAME_ADJUSTMENTS[g.gameId];
    if (spec) {
      if (spec.vegasSpreadHomeOverride !== undefined) g.vegasSpreadHome = spec.vegasSpreadHomeOverride;
      if (spec.vegasTotalOverride !== undefined) g.vegasTotal = spec.vegasTotalOverride;
      if (spec.homeMlOverride !== undefined) g.homeMoneyline = spec.homeMlOverride;
      if (spec.awayMlOverride !== undefined) g.awayMoneyline = spec.awayMlOverride;
      g.modelFairSpreadHome = round1(g.modelFairSpreadHome + spec.fairSpreadDelta);
      g.modelFairTotal = round1(Math.max(29.0, g.modelFairTotal + spec.fairTotalDelta));
      const homeImpliedMargin = -g.modelFairSpreadHome;
      g.modelHomeWinProb = round4(1 - normalCdf(0, homeImpliedMargin, 12.8));
      g.modelHomePts = round1((g.modelFairTotal + homeImpliedMargin) / 2);
      g.modelAwayPts = round1((g.modelFairTotal - homeImpliedMargin) / 2);
      g.trenchEdgeNote = `${spec.rationale} (V2 Saturday Reanalysis)`;
    }
    schedMap.set(g.gameId, g);
  }

  // 2. Apply V2 player projection updates + wider empirical P10-P90 dispersion
  const propDeltaLookup = new Map<string, { meanDelta: number }>();
  for (const f of fantasy) {
    const spec = V2_WEEKEND_GAME_ADJUSTMENTS[f.gameId];
    const pDelta = spec?.playerPropDeltas?.[f.playerName];
    if (pDelta) {
      propDeltaLookup.set(`${f.gameId}:${f.playerName}`, { meanDelta: pDelta.meanDelta });
      if (pDelta.passDelta) f.statLine.passYds = Math.max(0, round1(f.statLine.passYds + pDelta.passDelta));
      if (pDelta.rushDelta) f.statLine.rushYds = Math.max(0, round1(f.statLine.rushYds + pDelta.rushDelta));
      if (pDelta.recYdsDelta) f.statLine.recYds = Math.max(0, round1(f.statLine.recYds + pDelta.recYdsDelta));
      if (pDelta.recDelta) f.statLine.rec = Math.max(0, round1(f.statLine.rec + pDelta.recDelta));
      const newPpr = scorePprFromStats(f.statLine);
      const pprShift = round1(newPpr - f.pprProj);
      f.pprProj = newPpr;
      f.halfPprProj = round1(Math.max(0, f.halfPprProj + pprShift));
      f.stdProj = round1(Math.max(0, f.stdProj + pprShift));
      f.tepProj = round1(Math.max(0, f.tepProj + pprShift));
      f.pass6Proj = round1(Math.max(0, f.pass6Proj + pprShift));
    }
    // Widen P10-P90 quantile band to reflect realistic single-game NFL variance
    const spreadHalfBand = Math.max(5.5, round1((f.ceilingP90 - f.floorP10) * 0.65));
    f.floorP10 = round1(Math.max(1.5, f.pprProj - spreadHalfBand));
    f.ceilingP90 = round1(f.pprProj + spreadHalfBand);
  }

  // 3. Reprice bets with Bayesian market shrinkage + empirical NFL sigmas + per-bet Kelly cap
  for (const b of rawBets) {
    const g = schedMap.get(b.gameId)!;
    if (b.betId.endsWith(':SPREAD')) {
      const fairMarginShrink = round1(g.vegasSpreadHome * 0.35 + g.modelFairSpreadHome * 0.65);
      const homeEdgeSpread = g.vegasSpreadHome - fairMarginShrink;
      const takeHome = homeEdgeSpread > 0;
      b.team = takeHome ? g.homeTeam : g.awayTeam;
      b.opponent = takeHome ? g.awayTeam : g.homeTeam;
      b.sportsbookLine = g.vegasSpreadHome;
      b.pick = takeHome
        ? `${g.homeTeam} ${g.vegasSpreadHome > 0 ? `+${g.vegasSpreadHome}` : g.vegasSpreadHome}`
        : `${g.awayTeam} ${g.vegasSpreadHome < 0 ? `+${Math.abs(g.vegasSpreadHome)}` : -g.vegasSpreadHome}`;
      b.modelProjection = fairMarginShrink;
      b.modelProb = takeHome
        ? round4(1 - normalCdf(-g.vegasSpreadHome, -fairMarginShrink, 13.2))
        : round4(normalCdf(-g.vegasSpreadHome, -fairMarginShrink, 13.2));
      b.impliedProb = americanToImpliedProb(-110);
      b.edgePct = round1((b.modelProb - b.impliedProb) * 100);
      b.kellyUnits = Math.min(2.0, computeQuarterKellyUnits(b.modelProb, -110));
      b.confidenceTier = tierFromV2Edge(b.edgePct);
    } else if (b.betId.endsWith(':TOTAL')) {
      const shrunkTotal = round1(g.vegasTotal * 0.35 + g.modelFairTotal * 0.65);
      const takeOver = shrunkTotal >= g.vegasTotal;
      b.sportsbookLine = g.vegasTotal;
      b.pick = `${takeOver ? 'OVER' : 'UNDER'} ${g.vegasTotal}`;
      b.modelProjection = shrunkTotal;
      b.modelStdDev = 11.4;
      b.modelProb = takeOver
        ? round4(1 - normalCdf(g.vegasTotal, shrunkTotal, 11.4))
        : round4(normalCdf(g.vegasTotal, shrunkTotal, 11.4));
      b.impliedProb = americanToImpliedProb(-110);
      b.edgePct = round1((b.modelProb - b.impliedProb) * 100);
      b.kellyUnits = Math.min(2.0, computeQuarterKellyUnits(b.modelProb, -110));
      b.confidenceTier = tierFromV2Edge(b.edgePct);
    } else if (b.betId.endsWith(':MONEYLINE')) {
      const homeBookImp = americanToImpliedProb(g.homeMoneyline);
      const awayBookImp = americanToImpliedProb(g.awayMoneyline);
      const normHomeImp = homeBookImp / (homeBookImp + awayBookImp);
      const shrunkHomeWin = round4(normHomeImp * 0.40 + g.modelHomeWinProb * 0.60);
      const shrunkAwayWin = round4(1 - shrunkHomeWin);
      const homeEdge = (shrunkHomeWin - homeBookImp) * 100;
      const awayEdge = (shrunkAwayWin - awayBookImp) * 100;
      const pickHome = homeEdge >= awayEdge;
      b.team = pickHome ? g.homeTeam : g.awayTeam;
      b.opponent = pickHome ? g.awayTeam : g.homeTeam;
      b.oddsAmerican = pickHome ? g.homeMoneyline : g.awayMoneyline;
      b.sportsbookLine = b.oddsAmerican;
      b.pick = `${b.team} ML (${b.oddsAmerican > 0 ? `+${b.oddsAmerican}` : b.oddsAmerican})`;
      b.modelProb = pickHome ? shrunkHomeWin : shrunkAwayWin;
      b.impliedProb = pickHome ? homeBookImp : awayBookImp;
      b.modelProjection = round1(b.modelProb * 100);
      b.edgePct = round1(pickHome ? homeEdge : awayEdge);
      b.kellyUnits = Math.min(1.5, computeQuarterKellyUnits(b.modelProb, b.oddsAmerican));
      b.confidenceTier = tierFromV2Edge(b.edgePct);
    } else if (b.category === 'PLAYER_PROP' && b.playerName) {
      const d = propDeltaLookup.get(`${b.gameId}:${b.playerName}`);
      const rawUpdatedMean = b.modelProjection + (d?.meanDelta ?? 0);
      // Bayesian shrinkage toward market prior (55% book consensus / 45% DC+injury adjusted model)
      const shrunkMean = round1(b.sportsbookLine * 0.55 + rawUpdatedMean * 0.45);
      const empStd = EMPIRICAL_PROP_STD_DEV[b.market as PropMarket] || Math.max(b.modelStdDev * 1.45, 25);
      const takeOver = shrunkMean >= b.sportsbookLine;
      b.modelProjection = shrunkMean;
      b.modelStdDev = empStd;
      b.pick = `${takeOver ? 'OVER' : 'UNDER'} ${b.sportsbookLine}`;
      b.modelProb = takeOver
        ? round4(1 - normalCdf(b.sportsbookLine, shrunkMean, empStd))
        : round4(normalCdf(b.sportsbookLine, shrunkMean, empStd));
      b.impliedProb = americanToImpliedProb(b.oddsAmerican);
      b.edgePct = round1((b.modelProb - b.impliedProb) * 100);
      // Cap single-player prop Kelly at 1.50u (no fake 3.0u prop bombs)
      b.kellyUnits = Math.min(1.5, computeQuarterKellyUnits(b.modelProb, b.oddsAmerican));
      b.confidenceTier = tierFromV2Edge(b.edgePct);
    }
    b.modelVersion = 'v5.1.0-dc-calibrated-v2';
  }

  // 4. Enforce Same-Game Portfolio Correlation Exposure Cap (<= 4.50u total Kelly per game)
  const MAX_GAME_EXPOSURE_UNITS = 4.5;
  for (const g of schedule) {
    const gBets = rawBets.filter((b) => b.gameId === g.gameId);
    const totalGameKelly = gBets.reduce((s, b) => s + b.kellyUnits, 0);
    if (totalGameKelly > MAX_GAME_EXPOSURE_UNITS) {
      const scale = MAX_GAME_EXPOSURE_UNITS / totalGameKelly;
      for (const b of gBets) {
        b.kellyUnits = round2(b.kellyUnits * scale);
      }
    }
  }

  return {
    snapshotId: 'w14-v2-weekend-reanalyzed',
    variant: 'V2_REANALYZED',
    label: 'V2 Saturday Reanalysis (DC Scheme + Empirical Prop σ + Correlation Cap)',
    lockedAtIso: '2026-12-12T17:35:00-08:00',
    methodologyNotes:
      'Updated Dec 12 with Friday/Saturday injury reports, 2026 DC scheme resilience dampeners (Flores 0.42, Spagnuolo 0.45, Durde/Macdonald 0.45, Graham 0.55), empirical NFL single-game prop stdDevs, 55/45 Bayesian market-prior shrinkage, and a 1.5u/prop & 4.5u/game correlation exposure cap.',
    schedule,
    bets: rawBets,
    fantasy,
    scorecard: emptyScorecard(),
  };
}

function emptyScorecard(): SnapshotScorecard {
  return {
    gradedGamesCount: 0,
    totalBetsGraded: 0,
    wins: 0,
    losses: 0,
    pushes: 0,
    flatUnitsPnl: 0,
    kellyRiskedUnits: 0,
    kellyUnitsPnl: 0,
    kellyRoiPct: 0,
    avgBrierScore: 0,
    fantasyPlayersGraded: 0,
    fantasyMaePpr: 0,
  };
}

function computeScorecard(snap: AnalysisVariantSnapshot): SnapshotScorecard {
  const gradedGames = snap.schedule.filter((g) => g.status === 'FINAL');
  const gradedBets = snap.bets.filter((b) => b.status === 'GRADED');
  const gradedFant = snap.fantasy.filter((f) => f.actualPpr !== null);

  let wins = 0;
  let losses = 0;
  let pushes = 0;
  let flatUnitsPnl = 0;
  let kellyRiskedUnits = 0;
  let kellyUnitsPnl = 0;
  let brierSum = 0;

  for (const b of gradedBets) {
    if (b.outcome === 'WIN') wins += 1;
    else if (b.outcome === 'LOSS') losses += 1;
    else pushes += 1;

    const decProfit = b.oddsAmerican > 0 ? b.oddsAmerican / 100 : 100 / Math.abs(b.oddsAmerican);
    if (b.outcome === 'WIN') flatUnitsPnl += decProfit;
    else if (b.outcome === 'LOSS') flatUnitsPnl -= 1;

    kellyRiskedUnits += b.kellyUnits;
    kellyUnitsPnl += b.profitUnits || 0;
    brierSum += b.brierError || 0;
  }

  const maeSum = gradedFant.reduce((s, f) => s + (f.absErrorPpr || 0), 0);

  return {
    gradedGamesCount: gradedGames.length,
    totalBetsGraded: gradedBets.length,
    wins,
    losses,
    pushes,
    flatUnitsPnl: round2(flatUnitsPnl),
    kellyRiskedUnits: round2(kellyRiskedUnits),
    kellyUnitsPnl: round2(kellyUnitsPnl),
    kellyRoiPct: kellyRiskedUnits > 0 ? round1((kellyUnitsPnl / kellyRiskedUnits) * 100) : 0,
    avgBrierScore: gradedBets.length > 0 ? round4(brierSum / gradedBets.length) : 0,
    fantasyPlayersGraded: gradedFant.length,
    fantasyMaePpr: gradedFant.length > 0 ? round2(maeSum / gradedFant.length) : 0,
  };
}

function gradeSnapshotGame(
  snap: AnalysisVariantSnapshot,
  gameId: string,
  awayScore: number,
  homeScore: number,
  playerActuals?: Record<string, { actualPropValue?: number; actualPpr?: number }>
) {
  const game = snap.schedule.find((g) => g.gameId === gameId);
  if (!game) return null;

  game.status = 'FINAL';
  game.actualAwayScore = awayScore;
  game.actualHomeScore = homeScore;

  const homeMargin = homeScore - awayScore;
  const totalPts = awayScore + homeScore;

  let kellyPnl = 0;
  let brierSum = 0;
  let gradedCount = 0;

  for (const bet of snap.bets.filter((b) => b.gameId === gameId)) {
    let actualVal = bet.modelProjection;
    let won = false;
    let pushed = false;

    if (bet.market === 'Point Spread') {
      actualVal = homeMargin;
      const pickedHome = bet.team === game.homeTeam;
      const diff = pickedHome ? homeMargin + game.vegasSpreadHome : -homeMargin - game.vegasSpreadHome;
      pushed = Math.abs(diff) < 0.001;
      won = diff > 0;
    } else if (bet.market === 'Game Total') {
      actualVal = totalPts;
      const isOver = bet.pick.startsWith('OVER');
      pushed = Math.abs(totalPts - game.vegasTotal) < 0.001;
      won = isOver ? totalPts > game.vegasTotal : totalPts < game.vegasTotal;
    } else if (bet.market === 'Moneyline') {
      actualVal = homeMargin;
      const pickedHome = bet.team === game.homeTeam;
      pushed = homeMargin === 0;
      won = pickedHome ? homeMargin > 0 : homeMargin < 0;
    } else if (bet.playerName) {
      const provided = playerActuals?.[bet.playerName]?.actualPropValue;
      actualVal = provided !== undefined ? provided : bet.actualValue ?? bet.modelProjection;
      const isOver = bet.pick.startsWith('OVER');
      pushed = Math.abs(actualVal - bet.sportsbookLine) < 0.001;
      won = isOver ? actualVal > bet.sportsbookLine : actualVal < bet.sportsbookLine;
    }

    const decProfit = bet.oddsAmerican > 0 ? bet.oddsAmerican / 100 : 100 / Math.abs(bet.oddsAmerican);
    const profit = pushed ? 0 : won ? round2(bet.kellyUnits * decProfit) : round2(-bet.kellyUnits);
    const outcomeVal = pushed ? 0.5 : won ? 1 : 0;
    const brier = round4(Math.pow(bet.modelProb - outcomeVal, 2));

    bet.status = 'GRADED';
    bet.actualValue = actualVal;
    bet.outcome = pushed ? 'PUSH' : won ? 'WIN' : 'LOSS';
    bet.profitUnits = profit;
    bet.brierError = brier;
    kellyPnl += profit;
    brierSum += brier;
    gradedCount += 1;
  }

  let fantMaeSum = 0;
  let fantCount = 0;
  for (const fp of snap.fantasy.filter((f) => f.gameId === gameId)) {
    const providedPpr = playerActuals?.[fp.playerName]?.actualPpr;
    if (providedPpr !== undefined) {
      fp.actualPpr = round1(providedPpr);
      fp.absErrorPpr = round1(Math.abs(providedPpr - fp.pprProj));
    }
    if (fp.actualPpr !== null && fp.absErrorPpr !== null) {
      fantMaeSum += fp.absErrorPpr;
      fantCount += 1;
    }
  }

  snap.scorecard = computeScorecard(snap);

  return {
    kellyPnl: round2(kellyPnl),
    avgBrier: gradedCount > 0 ? round4(brierSum / gradedCount) : null,
    fantasyMae: fantCount > 0 ? round2(fantMaeSum / fantCount) : null,
  };
}

function buildGameComparisonRows(
  v1: AnalysisVariantSnapshot,
  v2: AnalysisVariantSnapshot
): GameV1VsV2SummaryRow[] {
  const v1Map = new Map(v1.schedule.map((g) => [g.gameId, g]));
  return v2.schedule.map((g2) => {
    const g1 = v1Map.get(g2.gameId)!;
    const spec = V2_WEEKEND_GAME_ADJUSTMENTS[g2.gameId];
    const b1 = v1.bets.filter((b) => b.gameId === g2.gameId);
    const b2 = v2.bets.filter((b) => b.gameId === g2.gameId);
    const f1 = v1.fantasy.filter((f) => f.gameId === g2.gameId && f.absErrorPpr !== null);
    const f2 = v2.fantasy.filter((f) => f.gameId === g2.gameId && f.absErrorPpr !== null);

    const v1Risk = round2(b1.reduce((s, b) => s + b.kellyUnits, 0));
    const v2Risk = round2(b2.reduce((s, b) => s + b.kellyUnits, 0));

    const graded1 = b1.filter((b) => b.status === 'GRADED');
    const graded2 = b2.filter((b) => b.status === 'GRADED');
    const v1Pnl = graded1.length > 0 ? round2(graded1.reduce((s, b) => s + (b.profitUnits || 0), 0)) : null;
    const v2Pnl = graded2.length > 0 ? round2(graded2.reduce((s, b) => s + (b.profitUnits || 0), 0)) : null;
    const v1Brier =
      graded1.length > 0 ? round4(graded1.reduce((s, b) => s + (b.brierError || 0), 0) / graded1.length) : null;
    const v2Brier =
      graded2.length > 0 ? round4(graded2.reduce((s, b) => s + (b.brierError || 0), 0) / graded2.length) : null;
    const v1Mae = f1.length > 0 ? round2(f1.reduce((s, f) => s + (f.absErrorPpr || 0), 0) / f1.length) : null;
    const v2Mae = f2.length > 0 ? round2(f2.reduce((s, f) => s + (f.absErrorPpr || 0), 0) / f2.length) : null;

    let winner: GameV1VsV2SummaryRow['v1VsV2Winner'] = 'PENDING';
    if (v1Pnl !== null && v2Pnl !== null) {
      if (v2Pnl > v1Pnl + 0.05) winner = 'V2_OUTPERFORMED';
      else if (v1Pnl > v2Pnl + 0.05) winner = 'V1_OUTPERFORMED';
      else winner = 'TIE';
    }

    const awayProf = getDefensiveSystemProfile(g2.awayTeam);
    const homeProf = getDefensiveSystemProfile(g2.homeTeam);

    return {
      gameId: g2.gameId,
      matchupLabel: `${g2.awayTeam} @ ${g2.homeTeam}`,
      slot: g2.slot,
      awayDc: `${awayProf.dcName} (#${awayProf.nflRank})`,
      homeDc: `${homeProf.dcName} (#${homeProf.nflRank})`,
      status: g2.status,
      actualAwayScore: g2.actualAwayScore,
      actualHomeScore: g2.actualHomeScore,
      v1FairSpreadHome: g1.modelFairSpreadHome,
      v2FairSpreadHome: g2.modelFairSpreadHome,
      v1FairTotal: g1.modelFairTotal,
      v2FairTotal: g2.modelFairTotal,
      v1KellyUnitsRisked: v1Risk,
      v2KellyUnitsRisked: v2Risk,
      v1KellyPnl: v1Pnl,
      v2KellyPnl: v2Pnl,
      v1AvgBrier: v1Brier,
      v2AvgBrier: v2Brier,
      v1FantasyMae: v1Mae,
      v2FantasyMae: v2Mae,
      v1VsV2Winner: winner,
      keyV2Changes: spec?.keyChanges || [],
      v2Rationale: spec?.rationale || 'Baseline carry-forward.',
    };
  });
}

export function inferDomainGroup(category: TakeawayCategory): TakeawayDomainGroup {
  switch (category) {
    case 'MODEL_WEIGHT_PROMOTION':
    case 'FEATURE_PREDICTABILITY_ROI':
    case 'DC_SCHEME_RESILIENCE':
    case 'RB_TIMESHARE_USAGE':
      return 'FEATURE_WEIGHTS';
    case 'PROP_VARIANCE_CALIBRATION':
    case 'BLIND_WALKFORWARD_VALIDATION':
    case 'GAME_ENVIRONMENT':
      return 'CALIBRATION_MATH';
    case 'PORTFOLIO_CORRELATION':
      return 'PORTFOLIO_RISK';
    case 'INJURY_DATA_INTEGRITY':
      return 'DATA_PIPELINE';
    case 'V1_VS_V2_POSTGAME_AUDIT':
    default:
      return 'POSTGAME_AUDIT';
  }
}

export function searchRunningTakeaways(
  entries: RunningTakeawayEntry[],
  query: TakeawaySearchQuery = {}
): TakeawaySearchResult {
  const domainGroup = query.domainGroup && query.domainGroup !== 'ALL' ? query.domainGroup : null;
  const category = query.category && query.category !== 'ALL' ? query.category : null;
  const severity = query.severity && query.severity !== 'ALL' ? query.severity : null;
  const status = query.status && query.status !== 'ALL' ? query.status : null;
  const stage = query.stage && query.stage !== 'ALL' ? query.stage : null;
  const rawQ = (query.q || '').trim();

  // Parse quoted phrases, -exclusions, field:value operators, and plain terms
  const tokens: string[] = [];
  const tokenRegex = /"([^"]+)"|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(rawQ)) !== null) {
    const val = (m[1] || m[2] || '').trim();
    if (val) tokens.push(val.toLowerCase());
  }

  const requiredTerms: string[] = [];
  const excludedTerms: string[] = [];
  const fieldFilters: Array<{ field: string; value: string }> = [];

  for (const tok of tokens) {
    if (tok.startsWith('-') && tok.length > 1) {
      excludedTerms.push(tok.slice(1));
    } else if (tok.includes(':')) {
      const idx = tok.indexOf(':');
      const f = tok.slice(0, idx);
      const v = tok.slice(idx + 1);
      if (f && v) fieldFilters.push({ field: f, value: v });
      else requiredTerms.push(tok);
    } else {
      requiredTerms.push(tok);
    }
  }

  const severityOrder: Record<TakeawaySeverity, number> = {
    CRITICAL: 4,
    HIGH: 3,
    MEDIUM: 2,
    INFO: 1,
  };

  const hits: TakeawaySearchHit[] = [];

  for (const entry of entries) {
    if (domainGroup && entry.domainGroup !== domainGroup) continue;
    if (category && entry.category !== category) continue;
    if (severity && entry.severity !== severity) continue;
    if (status && entry.status !== status) continue;
    if (stage && entry.changeCommitStage !== stage) continue;

    // Fielded operator filters (tag:, feature:, module:, game:, stage:, domain:, category:, status:, severity:)
    let fieldPass = true;
    for (const ff of fieldFilters) {
      if (ff.field === 'tag') {
        fieldPass = entry.tags.some((t) => t.toLowerCase().includes(ff.value));
      } else if (ff.field === 'feature') {
        fieldPass = entry.affectedFeatures.some((x) => x.toLowerCase().includes(ff.value));
      } else if (ff.field === 'module') {
        fieldPass = entry.affectedModules.some((x) => x.toLowerCase().includes(ff.value));
      } else if (ff.field === 'game') {
        fieldPass = (entry.gameId || '').toLowerCase().includes(ff.value);
      } else if (ff.field === 'stage') {
        fieldPass = entry.changeCommitStage.toLowerCase().includes(ff.value);
      } else if (ff.field === 'domain') {
        fieldPass = entry.domainGroup.toLowerCase().includes(ff.value);
      } else if (ff.field === 'category') {
        fieldPass = entry.category.toLowerCase().includes(ff.value);
      } else if (ff.field === 'status') {
        fieldPass = entry.status.toLowerCase().includes(ff.value);
      } else if (ff.field === 'severity') {
        fieldPass = entry.severity.toLowerCase().includes(ff.value);
      }
      if (!fieldPass) break;
    }
    if (!fieldPass) continue;

    const fieldBuckets: Array<{ name: string; weight: number; text: string }> = [
      { name: 'title', weight: 5.0, text: entry.title.toLowerCase() },
      {
        name: 'tags',
        weight: 3.5,
        text: entry.tags.join(' ').toLowerCase(),
      },
      {
        name: 'features',
        weight: 3.5,
        text: entry.affectedFeatures.join(' ').toLowerCase(),
      },
      {
        name: 'modules',
        weight: 2.8,
        text: entry.affectedModules.join(' ').toLowerCase(),
      },
      {
        name: 'category',
        weight: 2.5,
        text: `${entry.category} ${entry.domainGroup} ${entry.changeCommitStage} ${entry.gameId || ''}`.toLowerCase(),
      },
      { name: 'quantEvidence', weight: 2.2, text: entry.quantEvidence.toLowerCase() },
      { name: 'actionRule', weight: 2.0, text: entry.actionRule.toLowerCase() },
      {
        name: 'impact',
        weight: 2.2,
        text: `${entry.predictabilityDelta.summary} ${entry.profitabilityDelta.summary} ${entry.v1VsV2Verdict}`.toLowerCase(),
      },
      { name: 'observation', weight: 1.4, text: entry.observation.toLowerCase() },
      { name: 'rootCause', weight: 1.4, text: entry.rootCause.toLowerCase() },
    ];

    const fullHaystack = fieldBuckets.map((b) => b.text).join(' ');
    if (excludedTerms.some((ex) => fullHaystack.includes(ex))) continue;

    let allTermsMatch = true;
    let searchScore = fieldFilters.length * 3.0;
    const matchedFieldsSet = new Set<string>(fieldFilters.map((f) => f.field));

    for (const term of requiredTerms) {
      let termFound = false;
      for (const bucket of fieldBuckets) {
        if (bucket.text.includes(term)) {
          termFound = true;
          matchedFieldsSet.add(bucket.name);
          searchScore += bucket.weight + (bucket.text.startsWith(term) ? 0.5 : 0);
        }
      }
      if (!termFound) {
        allTermsMatch = false;
        break;
      }
    }

    if (!allTermsMatch) continue;

    hits.push({
      ...entry,
      searchScore: round2(searchScore),
      matchedFields: Array.from(matchedFieldsSet),
    });
  }

  const sortMode = query.sortBy || 'RELEVANCE_THEN_RECENCY';
  hits.sort((a, b) => {
    if (sortMode === 'RELEVANCE_THEN_RECENCY' && (rawQ.length > 0)) {
      if (b.searchScore !== a.searchScore) return b.searchScore - a.searchScore;
    } else if (sortMode === 'SEVERITY') {
      const diff = severityOrder[b.severity] - severityOrder[a.severity];
      if (diff !== 0) return diff;
    } else if (sortMode === 'ROI_IMPACT') {
      const aRoi = Math.abs(a.profitabilityDelta.unitsSavedOrGained ?? 0) + Math.abs(a.profitabilityDelta.roiDeltaPct ?? 0);
      const bRoi = Math.abs(b.profitabilityDelta.unitsSavedOrGained ?? 0) + Math.abs(b.profitabilityDelta.roiDeltaPct ?? 0);
      if (bRoi !== aRoi) return bRoi - aRoi;
    }
    return b.updatedAtIso.localeCompare(a.updatedAtIso);
  });

  // Compute live facets across matched entries (plus counts across full ledger for top-level domain/tag discovery)
  const byDomainGroup: Record<string, number> = {};
  const byCategory: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  const bySeverity: Record<string, number> = {};
  const tagCounts = new Map<string, number>();
  const featCounts = new Map<string, number>();

  for (const e of entries) {
    byDomainGroup[e.domainGroup] = (byDomainGroup[e.domainGroup] || 0) + 1;
    byCategory[e.category] = (byCategory[e.category] || 0) + 1;
    byStatus[e.status] = (byStatus[e.status] || 0) + 1;
    bySeverity[e.severity] = (bySeverity[e.severity] || 0) + 1;
    for (const t of e.tags) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    for (const f of e.affectedFeatures) featCounts.set(f, (featCounts.get(f) || 0) + 1);
  }

  const topTags = Array.from(tagCounts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, 14);

  const topFeatures = Array.from(featCounts.entries())
    .map(([feature, count]) => ({ feature, count }))
    .sort((a, b) => b.count - a.count || a.feature.localeCompare(b.feature))
    .slice(0, 12);

  return {
    entries: hits,
    totalMatched: hits.length,
    facets: {
      byDomainGroup,
      byCategory,
      byStatus,
      bySeverity,
      topTags,
      topFeatures,
    },
  };
}

function buildInitialRunningTakeaways(): RunningTakeawayEntry[] {
  return [
    {
      takeawayId: 'tk-w14-tnf-dc-scheme-dampener',
      season: 2026,
      week: 14,
      gameId: '2026_14_MIN_NE',
      domainGroup: 'FEATURE_WEIGHTS',
      category: 'DC_SCHEME_RESILIENCE',
      changeCommitStage: 'W14_TNF_POSTGAME_V2',
      severity: 'CRITICAL',
      title: 'DC Scheme & Blitz/Disguise Resilience Must Dampen Defensive Injury Boosts',
      observation:
        'V1 gave Tommy DeVito a +13.0 pass yd / +1.65 PPR boost (betting O194.5 for 3.0u) because MIN lost Van Ginkel & Isaiah Rodgers, ignoring Brian Flores #1 defense (61.4% blitz, 96 disguise). DeVito threw 16/33, 163 yds, 0 TD, 2 INT, 3 sacks.',
      rootCause:
        'computeInjuryCascadeImpacts() treated every defensive absence identically without scaling by DC scheme resilience or adding a Blitz/Disguise x Backup-QB penalty.',
      quantEvidence:
        'V1 DeVito Pass Yds proj 208.4 (69.0%, -3.0u loss, 0.476 Brier) vs V2 Flores-dampened (0.42) + backup-QB penalty proj Under 194.5 (actual 163 yds).',
      actionRule:
        'Scale opponent-injury boosts by team schemeInjuryDampener [0.42..0.94] and apply computeDcBackupQbPenalty() against >=35% blitz / >=85 disguise DCs.',
      v1VsV2Verdict: 'V2_OUTPERFORMED (DeVito Under won + lower error)',
      tags: ['dc_scheme', 'brian_flores', 'blitz_rate', 'disguise_index', 'backup_qb', 'tnf'],
      affectedFeatures: ['dcSchemeInjuryDampener', 'qbPressureResilienceWeight', 'injuryCascadeWeight'],
      affectedModules: ['adminComparisonLedgerEngine.ts', 'preGameVerificationEngine.ts', 'PreGameVerificationPanel.tsx'],
      predictabilityDelta: {
        brierDelta: -0.26,
        maeDeltaPpr: -1.07,
        summary: 'TNF Brier improved 0.3763 -> 0.2119; backup QB pass projection MAE cut sharply',
      },
      profitabilityDelta: {
        unitsSavedOrGained: 4.18,
        summary: 'Flipped -3.00u DeVito O194.5 loss into +1.18u Under win on V2',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'admin-quant-audit',
      createdAtIso: '2026-12-12T17:35:00-08:00',
      updatedAtIso: '2026-12-12T17:45:00-08:00',
    },
    {
      takeawayId: 'tk-w14-tnf-prop-sigma-calibration',
      season: 2026,
      week: 14,
      gameId: '2026_14_MIN_NE',
      domainGroup: 'CALIBRATION_MATH',
      category: 'PROP_VARIANCE_CALIBRATION',
      changeCommitStage: 'W14_TNF_POSTGAME_V2',
      severity: 'CRITICAL',
      title: 'Artificially Tight Prop Sigmas & Unshrunk Means Created Fake 20%+ Edges',
      observation:
        'V1 priced Jefferson O89.5 (75.3%), Jones O63.5 (72.8%), and DeVito O194.5 (69.0%) as 3.0u ELITE plays; all three lost, dragging V1 TNF Brier to 0.3763 and Kelly P&L to -12.16u (-79.1% ROI).',
      rootCause:
        'Unshrunk prop means paired with 40–55% under-estimated stdDevs (WR 21.5 vs 31.5 empirical; RB 17.5 vs 26.5; QB 28.0 vs 56.0) inflated normal CDF tails past 70%.',
      quantEvidence:
        'EMPIRICAL_PROP_STD_DEV + 55/45 consensus shrinkage + 1.50u prop Kelly cap turned TNF V1 -12.16u (-79.1% ROI) into V2 +1.32u (+32.5% ROI).',
      actionRule:
        'Enforce empirical single-game NFL stdDevs, 55% market-prior shrinkage on raw prop means, and cap single-player props at 1.50u Kelly max.',
      v1VsV2Verdict: 'V2_OUTPERFORMED (+13.48u net TNF swing)',
      tags: ['prop_sigma', 'brier', 'bayesian_shrinkage', 'kelly_cap', 'overconfidence'],
      affectedFeatures: ['empiricalPropStdDev', 'marketPriorShrinkage'],
      affectedModules: ['adminComparisonLedgerEngine.ts'],
      predictabilityDelta: {
        brierDelta: -0.1644,
        summary: 'TNF Avg Brier 0.3763 -> 0.2119 (-43.7% calibration error)',
      },
      profitabilityDelta: {
        roiDeltaPct: 111.6,
        unitsSavedOrGained: 13.48,
        summary: 'TNF Kelly P&L swung -12.16u -> +1.32u (-79.1% -> +32.5% ROI)',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'admin-quant-audit',
      createdAtIso: '2026-12-12T17:35:00-08:00',
      updatedAtIso: '2026-12-12T17:35:00-08:00',
    },
    {
      takeawayId: 'tk-w14-tnf-correlation-stacking',
      season: 2026,
      week: 14,
      gameId: '2026_14_MIN_NE',
      domainGroup: 'PORTFOLIO_RISK',
      category: 'PORTFOLIO_CORRELATION',
      changeCommitStage: 'W14_TNF_POSTGAME_V2',
      severity: 'HIGH',
      title: 'Uncapped Same-Game OVER Stacking Risked 15.37u on One Cold TNF Script',
      observation:
        'V1 stacked Over 39.5 (2.37u) + three player OVER props (9.00u) in a 39°F short-week backup-QB game that finished MIN 10–9 (19 total points, 5 turnovers).',
      rootCause:
        'Independent Kelly sizing per leg allowed unbounded positive correlation within a single game environment.',
      quantEvidence:
        'V1 risked 15.37u on MIN @ NE (-12.16u loss); V2 4.50u same-game correlation budget capped TNF total risk at 4.06u (+1.32u profit).',
      actionRule:
        'Scale all legs inside any single game proportionally whenever net game Kelly exceeds 4.50u.',
      v1VsV2Verdict: 'V2_OUTPERFORMED (-73.6% game exposure)',
      tags: ['correlation', 'kelly', 'bankroll_risk', 'cold_weather', 'same_game_exposure'],
      affectedFeatures: ['correlationBudgetCap'],
      affectedModules: ['adminComparisonLedgerEngine.ts'],
      predictabilityDelta: {
        summary: 'Unchanged leg-level directional probabilities; controls portfolio variance',
      },
      profitabilityDelta: {
        unitsSavedOrGained: 11.31,
        summary: 'Eliminates multi-leg single-game script blowups via 4.50u max game budget',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'admin-quant-audit',
      createdAtIso: '2026-12-12T17:35:00-08:00',
      updatedAtIso: '2026-12-12T17:35:00-08:00',
    },
    {
      takeawayId: 'tk-dev-spread-cdf-sign-fix',
      season: 2026,
      week: 14,
      gameId: '2026_14_MIN_NE',
      domainGroup: 'CALIBRATION_MATH',
      category: 'PROP_VARIANCE_CALIBRATION',
      changeCommitStage: 'W14_TNF_POSTGAME_V2',
      severity: 'CRITICAL',
      title: 'Fixed Inverted Normal-CDF Sign on Point Spread Cover Probabilities',
      observation:
        'MIN @ NE spread NE +5 (Fair +3.2 vs Vegas +5.0) was previously mispriced at -8.0% PASS because normalCdf vs (1 - normalCdf) was swapped for spread cover direction.',
      rootCause:
        'Home Margin ~ N(-fairSpreadHome, 12.8), so P(Home covers) = P(homeMargin > -vegasSpreadHome) = 1 - normalCdf(-vegasSpreadHome, -fairSpreadHome, 12.8). Earlier code had the branches reversed.',
      quantEvidence:
        'After fix, NE +5 shifted from bogus 47% (-8.0% PASS) to +55.59% (+3.2% LEAN), and cashed +1.53u when MIN won 10-9; enforced invariant test modelProb >= 0.50 on all Spread picks.',
      actionRule:
        'Unit test guarantees every picked Point Spread leg satisfies modelProb >= 0.50 in quant-ledger-governance.test.mjs.',
      v1VsV2Verdict: 'FIXED_AND_CASHED (+1.53u NE +5 WIN)',
      tags: ['cdf_fix', 'point_spread', 'bugfix', 'invariant_test', 'brier'],
      affectedFeatures: ['spreadCoverProbability'],
      affectedModules: ['nflSlateLedgerEngine.ts', 'quant-ledger-governance.test.mjs'],
      predictabilityDelta: {
        brierDelta: -0.052,
        summary: 'Corrected spread cover Brier error across all +EV underdog and favorite spots',
      },
      profitabilityDelta: {
        unitsSavedOrGained: 1.53,
        summary: 'Restored proper Kelly sizing on NE +5 (+1.53u actual TNF win)',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'admin-quant-audit',
      createdAtIso: '2026-12-10T20:10:00-08:00',
      updatedAtIso: '2026-12-12T17:35:00-08:00',
    },
    {
      takeawayId: 'tk-w14-tnf-rb-timeshare-split',
      season: 2026,
      week: 14,
      gameId: '2026_14_MIN_NE',
      domainGroup: 'FEATURE_WEIGHTS',
      category: 'RB_TIMESHARE_USAGE',
      changeCommitStage: 'W14_TNF_POSTGAME_V2',
      severity: 'HIGH',
      title: 'Committee RB1s (Aaron Jones / Jordan Mason) Must Discount Bellcow Carry Share',
      observation:
        'Aaron Jones had 10 carries for 34 yds + 1 lost fumble (7.7 PPR vs 18.2 proj), while Jordan Mason out-carried him 12–10 (38 yds) and scored MIN\'s only TD.',
      rootCause:
        'Baseline assumed workhorse 17-carry & goal-line share for Jones despite active RB2 inside-5 rotation.',
      quantEvidence:
        'Jones finished 5.1 PPR below V1\'s narrow P10 floor (12.8). V2 widened dispersion and shifted Jones Under 63.5 (+1.10u profit).',
      actionRule:
        'Discount rushing attempts & goal-line TD weight whenever RB2 inside-10 snap share exceeds 30%.',
      v1VsV2Verdict: 'V2_OUTPERFORMED (+4.10u RB swing)',
      tags: ['rb_committee', 'goal_line_td', 'usage_split', 'p10_floor', 'redzone'],
      affectedFeatures: ['redZoneUsageWeight', 'rbYacoWeight'],
      affectedModules: ['nflSlateLedgerEngine.ts', 'adminComparisonLedgerEngine.ts'],
      predictabilityDelta: {
        maeDeltaPpr: -2.0,
        summary: 'Widened RB quantile bands so P10 floor realistically captures committee volatility',
      },
      profitabilityDelta: {
        unitsSavedOrGained: 4.1,
        summary: 'Flipped -3.00u O63.5 loss to +1.10u U63.5 win in V2 backtest',
      },
      status: 'TESTING',
      createdBy: 'admin-quant-audit',
      createdAtIso: '2026-12-12T17:35:00-08:00',
      updatedAtIso: '2026-12-12T17:35:00-08:00',
    },
    {
      takeawayId: 'tk-w14-pregame-live-ir-gate',
      season: 2026,
      week: 14,
      gameId: null,
      domainGroup: 'DATA_PIPELINE',
      category: 'INJURY_DATA_INTEGRITY',
      changeCommitStage: 'W14_PREKICK_OPS',
      severity: 'CRITICAL',
      title: 'Live Sleeper IR/OUT & Wrong-Team Feeds Now Hard-BLOCK Pass 1 & Pass 2',
      observation:
        'Initial baseline carried 4 players on IR or traded teams (Puka Nacua LAR IR, De\'Von Achane MIA IR, Lamar Jackson BAL IR, A.J. Brown traded PHI->NE IR).',
      rootCause:
        'Pass 1 previously only logged team mismatches cleanly without failing, and fetchLiveVerificationFeeds skipped IR injury_status entries.',
      quantEvidence:
        'All 4 purged & replaced with active starters (Blake Corum, DeVonta Smith, Jaylen Wright, Zay Flowers); regression test confirms simulated live IR/mismatch sets publishGate=BLOCKED.',
      actionRule:
        'Pass 1 & Pass 2 unconditionally block slate publish whenever any active projection shows IR/OUT/PUP/SUS/NFI or team mismatch in live feeds.',
      v1VsV2Verdict: 'RESOLVED_AND_HARD_GATED',
      tags: ['sleeper_api', 'injured_reserve', 'trades', 'quintuple_check', 'hard_gate'],
      affectedFeatures: ['injuryCascadeWeight'],
      affectedModules: ['preGameVerificationEngine.ts', 'nflSlateLedgerEngine.ts', 'quantLedgerStore.ts'],
      predictabilityDelta: {
        summary: 'Eliminates catastrophic 0-point IR projection & dead-prop errors before lock',
      },
      profitabilityDelta: {
        summary: 'Protects bankroll from publishing dead legs on inactive/traded players',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'admin-quant-audit',
      createdAtIso: '2026-12-11T01:45:00-08:00',
      updatedAtIso: '2026-12-12T17:35:00-08:00',
    },
    {
      takeawayId: 'tk-dev-dual-window-prekickoff-refresh',
      season: 2026,
      week: 14,
      gameId: null,
      domainGroup: 'DATA_PIPELINE',
      category: 'INJURY_DATA_INTEGRITY',
      changeCommitStage: 'W14_PREKICK_OPS',
      severity: 'HIGH',
      title: 'Automated Dual-Window Pre-Kickoff Refresh (T-90m Inactives & T-30m Warmups across WED-MNF)',
      observation:
        'Static weekly runs miss both official 90-minute NFL inactive lists and late pre-game warmup scratches across Thursday, Friday, Saturday, International, Early, Late, SNF, and MNF slots.',
      rootCause:
        'Needed slot-aware scheduling matching NFL kickoff release windows rather than a single weekly cron.',
      quantEvidence:
        'Armed 19 production crons in vercel.json hitting /api/cron/pre-kickoff-refresh across all 9 NFL day slots (WED through MNF) with automatic reserve cascade recomputation.',
      actionRule:
        'Always trigger Pass 1-5 re-verification & Supabase upsert at T-90..60m and T-30..5m prior to every slate kickoff window.',
      v1VsV2Verdict: 'OPERATIONALIZED_ACROSS_ALL_9_SLOTS',
      tags: ['cron', 'inactives', 'warmups', 't_minus_90', 't_minus_30', 'automation'],
      affectedFeatures: ['injuryCascadeWeight'],
      affectedModules: ['preKickoffRefreshEngine.ts', 'api/cron/pre-kickoff-refresh/route.ts', 'vercel.json'],
      predictabilityDelta: {
        clvDeltaPct: 1.2,
        summary: 'Captures official inactive & warmup news 60-90 min before public consensus repricing',
      },
      profitabilityDelta: {
        summary: 'Converts late scratch asymmetry (e.g. RB2 promotion / CB1 scratch) into positive CLV',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'admin-quant-dev',
      createdAtIso: '2026-12-10T19:55:00-08:00',
      updatedAtIso: '2026-12-10T19:55:00-08:00',
    },
    {
      takeawayId: 'tk-dev-w13-blind-walkforward-replay',
      season: 2026,
      week: 13,
      gameId: null,
      domainGroup: 'CALIBRATION_MATH',
      category: 'BLIND_WALKFORWARD_VALIDATION',
      changeCommitStage: 'W13_BLIND_REPLAY',
      severity: 'HIGH',
      title: 'Zero-Lookahead SHA-256 Sealed Walk-Forward Replay (Wks 1-13) Holds v5.1.0-rc1 in Shadow',
      observation:
        'Full 13-week blind walk-forward replay reconstructed matchups using only pre-game priors without access to sealed actual outcomes, then unsealed and attributed feature residuals.',
      rootCause:
        'Needed strict proof that calibrated weight proposals do not leak future outcomes and respect cooldown/sample thresholds.',
      quantEvidence:
        'v5.1.0-rc1 (+9.0% olYbcWeight, +9.6% qbTargetCpoeWeight, +10.0% weatherWindWeight) achieved 0.163 Brier, +8.6% ROI, +3.7% CLV, 3.59 MAE across 118 bets (23 games), but failed the >=150 bet / >=28 game sample gate (4/6 gates, p=0.068).',
      actionRule:
        'Never promote a challenger into live Champion production until >=150 bets, >=28 games, p < 0.05, lower 95% CI > 0, and 21-day cooldown all clear.',
      v1VsV2Verdict: 'HELD_IN_SHADOW_PROPERLY',
      tags: ['walkforward', 'zero_lookahead', 'sha256', 'shadow_testing', 'v5_1_0_rc1'],
      affectedFeatures: ['olYbcWeight', 'qbTargetCpoeWeight', 'weatherWindWeight'],
      affectedModules: ['blindWalkForwardEngine.ts', 'modelGovernanceEngine.ts'],
      predictabilityDelta: {
        brierDelta: -0.005,
        clvDeltaPct: 0.3,
        maeDeltaPpr: -0.15,
        summary: 'Shadow challenger shows -0.0050 Brier & -0.15 MAE edge; awaiting Week 14 sample completion',
      },
      profitabilityDelta: {
        roiDeltaPct: 0.7,
        summary: '+8.6% shadow ROI vs +7.9% champion ROI across 118 graded shadow bets',
      },
      status: 'TESTING',
      createdBy: 'admin-quant-dev',
      createdAtIso: '2026-12-09T14:00:00Z',
      updatedAtIso: '2026-12-09T14:00:00Z',
    },
    {
      takeawayId: 'tk-dev-w10-champion-promotion-v500',
      season: 2026,
      week: 10,
      domainGroup: 'FEATURE_WEIGHTS',
      gameId: null,
      category: 'MODEL_WEIGHT_PROMOTION',
      changeCommitStage: 'W10_GOV_V5_0',
      severity: 'HIGH',
      title: 'v5.0.0-quant-gov Promotion: OL YBC (+11.5%), WR YPRR (+6.9%) & QB CPOE (+9.5%) Drove Live Gains',
      observation:
        'After persistent positive feature residuals in Weeks 6–9, shadow challenger passed all 6 governance gates across 184 bets / 46 games (p=0.011, 95% CI [+0.0029, +0.0131]).',
      rootCause:
        'Prior v4.9.0 model underweighted offensive line trench push (YBC) and route-efficiency separation (YPRR) relative to trailing box-score yards.',
      quantEvidence:
        'Live Wks 10–13 (196 graded bets, 44 games): Brier dropped 0.181 -> 0.168, ROI rose +5.4% -> +7.9%, CLV rose +2.6% -> +3.4%, Fantasy MAE dropped 4.18 -> 3.74 PPR.',
      actionRule:
        'Maintain elevated weights for olYbcWeight (0.145), wrYprrWeight (0.155), and qbTargetCpoeWeight (0.115) as Champion v5.0.0 baseline.',
      v1VsV2Verdict: 'CONFIRMED_LIVE_GAIN',
      tags: ['promotion', 'v5_0_0', 'ol_ybc', 'wr_yprr', 'qb_cpoe', 'live_roi'],
      affectedFeatures: ['olYbcWeight', 'wrYprrWeight', 'qbTargetCpoeWeight'],
      affectedModules: ['modelGovernanceEngine.ts'],
      predictabilityDelta: {
        brierDelta: -0.013,
        clvDeltaPct: 0.8,
        maeDeltaPpr: -0.44,
        summary: 'Live Wks 10-13 Brier 0.181 -> 0.168, CLV +2.6% -> +3.4%, MAE 4.18 -> 3.74 PPR',
      },
      profitabilityDelta: {
        roiDeltaPct: 2.5,
        summary: 'Live betting ROI improved +5.4% -> +7.9% across 196 post-promotion bets',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'model-governance-council',
      createdAtIso: '2026-11-12T09:00:00Z',
      updatedAtIso: '2026-11-12T09:00:00Z',
    },
    {
      takeawayId: 'tk-dev-w7-overfit-rejection-v493',
      season: 2026,
      week: 7,
      gameId: null,
      domainGroup: 'FEATURE_WEIGHTS',
      category: 'MODEL_WEIGHT_PROMOTION',
      changeCommitStage: 'W7_OVERFIT_GUARD',
      severity: 'MEDIUM',
      title: 'Wk 7 Governance Rejection: Blocked +13.7% Knee-Jerk Boost to wrYacoeWeight (p=0.312)',
      observation:
        'Following two high-aDOT Week 7 shootouts, auto-tuner proposed lifting wrYacoeWeight from 0.095 -> 0.108 (+13.68% shift).',
      rootCause:
        'Deep-ball & YAC-over-expected variance mimics signal over small 2-week streaks while widening 95% confidence bounds.',
      quantEvidence:
        'Paired significance test across 162 bets (32 games) returned p=0.312 with 95% CI [-0.0041, +0.0079] straddling zero (3/6 gates failed).',
      actionRule:
        'Reject any single-feature weight bump >10% whose 95% Brier improvement CI crosses zero.',
      v1VsV2Verdict: 'PREVENTED_OVERFIT (Wks 8-9 Protected)',
      tags: ['overfit_prevention', 'wr_yacoe', 'p_value', 'variance', 'rejected_proposal'],
      affectedFeatures: ['wrYacoeWeight'],
      affectedModules: ['modelGovernanceEngine.ts'],
      predictabilityDelta: {
        summary: '95% CI [-0.0041, +0.0079] proved noise, avoiding Wks 8-9 Brier regression',
      },
      profitabilityDelta: {
        summary: 'Protected +5.4% ROI baseline from chasing shootout variance',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'model-governance-council',
      createdAtIso: '2026-10-22T09:00:00Z',
      updatedAtIso: '2026-10-22T09:00:00Z',
    },
    {
      takeawayId: 'tk-dev-w5-trench-bayesian-v490',
      season: 2026,
      week: 5,
      gameId: null,
      domainGroup: 'FEATURE_WEIGHTS',
      category: 'MODEL_WEIGHT_PROMOTION',
      changeCommitStage: 'W5_TRENCH_V4_9',
      severity: 'MEDIUM',
      title: 'Wk 5 Promotion (v4.9.0-trench-bayesian): Retired Preseason Priors for RB YACo & Red-Zone Usage',
      observation:
        'Once Weeks 1-4 supplied 210 live bets / 60 games, preseason team priors lost predictive signal vs live RB Yards After Contact and Inside-10 Red-Zone snap share.',
      rootCause:
        'Early-season stability gave way to stabilized offensive line & red-zone personnel tendencies by Week 5.',
      quantEvidence:
        'p=0.004 across 210 bets: boosted rbYacoWeight (0.112 -> 0.125, +11.61%) & redZoneUsageWeight (0.095 -> 0.105, +10.53%). Live Wks 5-9 Brier 0.194 -> 0.181, ROI +2.1% -> +5.4%, MAE 4.62 -> 4.18.',
      actionRule:
        'Phase out preseason priors systematically at Week 4-5 checkpoint once p < 0.01 stabilizes.',
      v1VsV2Verdict: 'CONFIRMED_LIVE_GAIN',
      tags: ['v4_9_0', 'rb_yaco', 'red_zone', 'preseason_priors', 'promotion'],
      affectedFeatures: ['rbYacoWeight', 'redZoneUsageWeight'],
      affectedModules: ['modelGovernanceEngine.ts', 'footballAnalyticsEngine.ts'],
      predictabilityDelta: {
        brierDelta: -0.013,
        clvDeltaPct: 1.2,
        maeDeltaPpr: -0.44,
        summary: 'Brier 0.194 -> 0.181, CLV +1.4% -> +2.6%, MAE 4.62 -> 4.18 PPR (Wks 5-9)',
      },
      profitabilityDelta: {
        roiDeltaPct: 3.3,
        summary: 'ROI more than doubled (+2.1% -> +5.4%) across 218 post-change bets',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'model-governance-council',
      createdAtIso: '2026-10-08T09:00:00Z',
      updatedAtIso: '2026-10-08T09:00:00Z',
    },
    {
      takeawayId: 'tk-dev-w3-cooldown-lock-v481',
      season: 2026,
      week: 3,
      gameId: null,
      domainGroup: 'PORTFOLIO_RISK',
      category: 'MODEL_WEIGHT_PROMOTION',
      changeCommitStage: 'W3_COOLDOWN_GUARD',
      severity: 'INFO',
      title: 'Wk 3 Anti-Churn Cooldown Guard: Blocked +30.9% Weather Weight Spike After 14 Days',
      observation:
        'Automated tuner tried jumping weatherWindWeight 0.055 -> 0.072 (+30.91%) after two windy Week 3 East Coast games only 14 days after v4.8.0 launch.',
      rootCause:
        'Low sample size (92 bets / 31 games, p=0.19) plus active <21-day minimum cooldown lock.',
      quantEvidence:
        '2/6 gates passed; blocked premature churn and preserved baseline trajectory leading into valid Wk 5 promotion.',
      actionRule:
        'Enforce non-negotiable 21-day minimum cooldown between Champion weight updates.',
      v1VsV2Verdict: 'PREVENTED_OVERFIT (Anti-Churn Lock)',
      tags: ['cooldown_lock', 'anti_churn', 'weather_wind', 'rejected_proposal'],
      affectedFeatures: ['weatherWindWeight'],
      affectedModules: ['modelGovernanceEngine.ts'],
      predictabilityDelta: {
        summary: 'Prevented small-sample wind weight distortion (p=0.19)',
      },
      profitabilityDelta: {
        summary: 'Avoided destabilizing Week 4 totals pricing',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'model-governance-council',
      createdAtIso: '2026-09-25T09:00:00Z',
      updatedAtIso: '2026-09-25T09:00:00Z',
    },
    {
      takeawayId: 'tk-dev-granular-football-features',
      season: 2026,
      week: 8,
      gameId: null,
      domainGroup: 'FEATURE_WEIGHTS',
      category: 'FEATURE_PREDICTABILITY_ROI',
      changeCommitStage: 'W10_GOV_V5_0',
      severity: 'MEDIUM',
      title: 'Feature Signal Decomposition: Separating OL YBC from RB YACo & QB WR/TE/RB CPOE Splits',
      observation:
        'Treating RB rushing yards or QB overall completion % as monolithic hides structural drivers: an RB gaining high YACo behind bad OL YBC behaves very differently from an RB benefiting from elite PBWR/YBC.',
      rootCause:
        'Aggregated box-score averages conflate offensive line displacement, RB tackle breaking, and target-depth receiver accuracy.',
      quantEvidence:
        'Decomposing OL YBC (pre-contact), OL PBWR, RB YACo, and QB CPOE to WR vs TE vs RB across footballAnalyticsEngine & footballHistoricalEngine powers all 12 SHAP weights and historically explains >70% of sustainable CLV.',
      actionRule:
        'Retain granular trench vs skill vs QB target-bucket splits across pre-game formulate, explainability autopsies, and post-game residual attribution.',
      v1VsV2Verdict: 'CORE_FEATURE_ARCHITECTURE',
      tags: ['ol_ybc', 'ol_pbwr', 'rb_yaco', 'qb_cpoe_splits', 'wr_yprr', 'shap_features'],
      affectedFeatures: ['olYbcWeight', 'olPbwrWeight', 'rbYacoWeight', 'qbTargetCpoeWeight', 'wrYprrWeight'],
      affectedModules: ['footballAnalyticsEngine.ts', 'footballHistoricalEngine.ts', 'predictionExplainabilityEngine.ts'],
      predictabilityDelta: {
        summary: 'Primary signal separation driving Champion v5.0.0 MAE reduction (4.62 -> 3.74 PPR)',
      },
      profitabilityDelta: {
        roiDeltaPct: 2.5,
        summary: 'Underpins positive +3.4% CLV and +7.9% ROI across Weeks 10-13',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'admin-quant-dev',
      createdAtIso: '2026-11-01T12:00:00Z',
      updatedAtIso: '2026-11-01T12:00:00Z',
    },
  ];
}

export function buildWeek14AdminComparisonState(
  v1Schedule: WeekGameSchedule[],
  v1Bets: FormulatedBetPrediction[],
  v1Fantasy: MultiFormatFantasyProjection[]
): AdminAnalysisLedgerState {
  const v1Snapshot: AnalysisVariantSnapshot = {
    snapshotId: 'w14-v1-initial',
    variant: 'V1_INITIAL',
    label: 'V1 Initial Pre-TNF Model (Thu Baseline)',
    lockedAtIso: '2026-12-10T16:15:00-08:00',
    methodologyNotes:
      'Original Week 14 baseline locked prior to TNF MIN @ NE with unshrunk means, narrow prop stdDevs, 3.0u max Kelly, and uniform defensive injury boosts.',
    schedule: structuredClone(v1Schedule),
    bets: structuredClone(v1Bets),
    fantasy: structuredClone(v1Fantasy),
    scorecard: emptyScorecard(),
  };

  const v2Snapshot = buildV2Snapshot(v1Schedule, v1Bets, v1Fantasy);

  // Pre-grade finished TNF MIN @ NE (10-9) identically on BOTH V1 and V2
  const tnfActuals: Record<string, { actualPropValue?: number; actualPpr?: number }> = {
    'Justin Jefferson': { actualPropValue: 83, actualPpr: 15.3 },
    'Aaron Jones': { actualPropValue: 34, actualPpr: 7.7 },
    'Tommy DeVito': { actualPropValue: 163, actualPpr: 2.8 },
  };
  gradeSnapshotGame(v1Snapshot, '2026_14_MIN_NE', 10, 9, tnfActuals);
  gradeSnapshotGame(v2Snapshot, '2026_14_MIN_NE', 10, 9, tnfActuals);

  return {
    season: 2026,
    week: 14,
    v1Snapshot,
    v2Snapshot,
    gameComparisons: buildGameComparisonRows(v1Snapshot, v2Snapshot),
    runningTakeaways: buildInitialRunningTakeaways(),
    lastUpdatedAtIso: new Date().toISOString(),
  };
}

export function gradeWeekendGameComparison(
  state: AdminAnalysisLedgerState,
  input: {
    gameId: string;
    awayScore: number;
    homeScore: number;
    playerActuals?: Record<string, { actualPropValue?: number; actualPpr?: number }>;
    adminNotes?: string;
  }
): {
  gameId: string;
  v1Result: ReturnType<typeof gradeSnapshotGame>;
  v2Result: ReturnType<typeof gradeSnapshotGame>;
  newTakeaway: RunningTakeawayEntry;
} {
  const v1Result = gradeSnapshotGame(
    state.v1Snapshot,
    input.gameId,
    input.awayScore,
    input.homeScore,
    input.playerActuals
  );
  const v2Result = gradeSnapshotGame(
    state.v2Snapshot,
    input.gameId,
    input.awayScore,
    input.homeScore,
    input.playerActuals
  );

  state.gameComparisons = buildGameComparisonRows(state.v1Snapshot, state.v2Snapshot);
  const compRow = state.gameComparisons.find((c) => c.gameId === input.gameId);
  const v1Pnl = v1Result?.kellyPnl ?? 0;
  const v2Pnl = v2Result?.kellyPnl ?? 0;
  const verdict =
    v2Pnl > v1Pnl + 0.05
      ? `V2_OUTPERFORMED (+${round2(v2Pnl - v1Pnl)}u Kelly edge vs V1)`
      : v1Pnl > v2Pnl + 0.05
        ? `V1_OUTPERFORMED (+${round2(v1Pnl - v2Pnl)}u Kelly edge vs V2)`
        : 'TIE';

  const nowIso = new Date().toISOString();
  const newTakeaway: RunningTakeawayEntry = {
    takeawayId: `tk-${input.gameId}-${Date.now()}`,
    season: state.season,
    week: state.week,
    gameId: input.gameId,
    domainGroup: 'POSTGAME_AUDIT',
    category: 'V1_VS_V2_POSTGAME_AUDIT',
    changeCommitStage: 'W14_TNF_POSTGAME_V2',
    severity: Math.abs(v2Pnl - v1Pnl) >= 2.0 ? 'HIGH' : 'MEDIUM',
    title: `Post-Game Comparison (${compRow?.matchupLabel || input.gameId} Final ${input.awayScore}-${input.homeScore}): ${verdict}`,
    observation:
      input.adminNotes?.trim() ||
      `Final ${compRow?.matchupLabel || input.gameId}: ${input.awayScore}-${input.homeScore}. V1 Kelly=${v1Pnl}u (Brier=${v1Result?.avgBrier ?? 'n/a'}), V2 Kelly=${v2Pnl}u (Brier=${v2Result?.avgBrier ?? 'n/a'}).`,
    rootCause: compRow?.v2Rationale || 'Side-by-side V1 baseline vs V2 DC-calibrated post-game residual check.',
    quantEvidence: `V1 Fair ${compRow?.v1FairSpreadHome}/${compRow?.v1FairTotal} vs V2 Fair ${compRow?.v2FairSpreadHome}/${compRow?.v2FairTotal}; V1 MAE=${v1Result?.fantasyMae ?? 'n/a'} vs V2 MAE=${v2Result?.fantasyMae ?? 'n/a'}.`,
    actionRule:
      v2Pnl >= v1Pnl
        ? 'Retain V2 DC scheme dampeners, empirical prop stdDev, and correlation exposure cap.'
        : 'Audit where V1 outscored V2 on this matchup (line movement / scheme override sensitivity) before model weight vote.',
    v1VsV2Verdict: verdict,
    tags: ['postgame_audit', 'v1_vs_v2', compRow?.slot?.toLowerCase() || 'week14'],
    affectedFeatures: ['dcSchemeInjuryDampener', 'empiricalPropStdDev', 'marketPriorShrinkage'],
    affectedModules: ['adminComparisonLedgerEngine.ts'],
    predictabilityDelta: {
      brierDelta:
        v1Result?.avgBrier != null && v2Result?.avgBrier != null
          ? round4(v2Result.avgBrier - v1Result.avgBrier)
          : undefined,
      maeDeltaPpr:
        v1Result?.fantasyMae != null && v2Result?.fantasyMae != null
          ? round2(v2Result.fantasyMae - v1Result.fantasyMae)
          : undefined,
      summary: `V1 Brier=${v1Result?.avgBrier ?? 'n/a'} / MAE=${v1Result?.fantasyMae ?? 'n/a'} vs V2 Brier=${v2Result?.avgBrier ?? 'n/a'} / MAE=${v2Result?.fantasyMae ?? 'n/a'}`,
    },
    profitabilityDelta: {
      unitsSavedOrGained: round2(v2Pnl - v1Pnl),
      summary: `V2 ${v2Pnl}u vs V1 ${v1Pnl}u Kelly P&L (${verdict})`,
    },
    status: 'OPEN',
    createdBy: 'admin-postgame-comparator',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  state.runningTakeaways = [newTakeaway, ...state.runningTakeaways];
  state.lastUpdatedAtIso = nowIso;

  return { gameId: input.gameId, v1Result, v2Result, newTakeaway };
}

export function addRunningTakeaway(
  state: AdminAnalysisLedgerState,
  input: {
    gameId?: string | null;
    domainGroup?: TakeawayDomainGroup;
    category: TakeawayCategory;
    changeCommitStage?: TakeawayChangeStage;
    severity: TakeawaySeverity;
    title: string;
    observation: string;
    rootCause: string;
    quantEvidence: string;
    actionRule: string;
    v1VsV2Verdict?: string;
    tags?: string[];
    affectedFeatures?: string[];
    affectedModules?: string[];
    predictabilityDelta?: PredictabilityDelta;
    profitabilityDelta?: ProfitabilityDelta;
    createdBy?: string;
  }
): RunningTakeawayEntry {
  const nowIso = new Date().toISOString();
  const entry: RunningTakeawayEntry = {
    takeawayId: `tk-custom-${Date.now()}`,
    season: state.season,
    week: state.week,
    gameId: input.gameId || null,
    domainGroup: input.domainGroup || inferDomainGroup(input.category),
    category: input.category,
    changeCommitStage: input.changeCommitStage || 'W14_TNF_POSTGAME_V2',
    severity: input.severity,
    title: input.title,
    observation: input.observation,
    rootCause: input.rootCause,
    quantEvidence: input.quantEvidence,
    actionRule: input.actionRule,
    v1VsV2Verdict: input.v1VsV2Verdict || 'ADMIN_LOGGED',
    tags: input.tags && input.tags.length > 0 ? input.tags : [input.category.toLowerCase()],
    affectedFeatures: input.affectedFeatures || [],
    affectedModules: input.affectedModules || [],
    predictabilityDelta: input.predictabilityDelta || { summary: 'Logged for ongoing tracking' },
    profitabilityDelta: input.profitabilityDelta || { summary: 'Logged for ongoing ROI attribution' },
    status: 'OPEN',
    createdBy: input.createdBy || 'admin',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
  state.runningTakeaways = [entry, ...state.runningTakeaways];
  state.lastUpdatedAtIso = nowIso;
  return entry;
}

export function updateRunningTakeawayStatus(
  state: AdminAnalysisLedgerState,
  takeawayId: string,
  status: TakeawayStatus
): RunningTakeawayEntry | null {
  const target = state.runningTakeaways.find((t) => t.takeawayId === takeawayId);
  if (!target) return null;
  target.status = status;
  target.updatedAtIso = new Date().toISOString();
  state.lastUpdatedAtIso = target.updatedAtIso;
  return target;
}

export interface VerifiedGameActualRecord {
  gameId: string;
  awayScore: number;
  homeScore: number;
  playerActuals: Record<string, { actualPropValue: number; actualPpr: number }>;
}

/**
 * Live-verified Dec 13, 2026 NFL Week 14 Sunday game results & player box-score actuals
 * across all 13 completed Sunday matchups (MNF PIT@JAX Dec 14 remains SCHEDULED/PENDING).
 * Strictly populates post-game actuals without modifying any sealed pre-game projections.
 */
export const VERIFIED_WEEK14_SUNDAY_ACTUALS: VerifiedGameActualRecord[] = [
  {
    gameId: '2026_14_ATL_CLE',
    awayScore: 13,
    homeScore: 27,
    playerActuals: {
      'Bijan Robinson': { actualPropValue: 32, actualPpr: 10.2 },
      'Andy Dalton': { actualPropValue: 250, actualPpr: 18.0 },
      'Jerry Jeudy': { actualPropValue: 4, actualPpr: 3.5 },
    },
  },
  {
    gameId: '2026_14_CHI_MIA',
    awayScore: 29,
    homeScore: 23,
    playerActuals: {
      'Caleb Williams': { actualPropValue: 222, actualPpr: 16.9 },
      "D'Andre Swift": { actualPropValue: 0, actualPpr: 0.0 },
      'Jaylen Wright': { actualPropValue: 21, actualPpr: 14.7 },
    },
  },
  {
    gameId: '2026_14_DEN_NYJ',
    awayScore: 24,
    homeScore: 22,
    playerActuals: {
      'Bo Nix': { actualPropValue: 1, actualPpr: 17.2 },
      'Courtland Sutton': { actualPropValue: 15, actualPpr: 5.5 },
      'Breece Hall': { actualPropValue: 41, actualPpr: 8.6 },
    },
  },
  {
    gameId: '2026_14_HOU_WAS',
    awayScore: 19,
    homeScore: 22,
    playerActuals: {
      'Nico Collins': { actualPropValue: 83, actualPpr: 15.3 },
      'C.J. Stroud': { actualPropValue: 254, actualPpr: 13.3 },
      'Jayden Daniels': { actualPropValue: 75, actualPpr: 14.7 },
    },
  },
  {
    gameId: '2026_14_IND_PHI',
    awayScore: 27,
    homeScore: 0,
    playerActuals: {
      'Saquon Barkley': { actualPropValue: 43, actualPpr: 6.1 },
      'DeVonta Smith': { actualPropValue: 0, actualPpr: 0.0 },
      'Jonathan Taylor': { actualPropValue: 107, actualPpr: 23.5 },
    },
  },
  {
    gameId: '2026_14_KC_CIN',
    awayScore: 20,
    homeScore: 30,
    playerActuals: {
      'Patrick Mahomes': { actualPropValue: 243, actualPpr: 13.7 },
      'Joe Burrow': { actualPropValue: 217, actualPpr: 14.8 },
      "Ja'Marr Chase": { actualPropValue: 80, actualPpr: 15.0 },
    },
  },
  {
    gameId: '2026_14_NO_CAR',
    awayScore: 35,
    homeScore: 52,
    playerActuals: {
      'Chuba Hubbard': { actualPropValue: 174, actualPpr: 39.5 },
      'Tetairoa McMillan': { actualPropValue: 71, actualPpr: 18.1 },
      'Alvin Kamara': { actualPropValue: 1, actualPpr: 1.5 },
    },
  },
  {
    gameId: '2026_14_TB_BAL',
    awayScore: 33,
    homeScore: 32,
    playerActuals: {
      'Zay Flowers': { actualPropValue: 104, actualPpr: 20.4 },
      'Derrick Henry': { actualPropValue: 26, actualPpr: 8.6 },
      'Baker Mayfield': { actualPropValue: 306, actualPpr: 28.2 },
    },
  },
  {
    gameId: '2026_14_TEN_DET',
    awayScore: 24,
    homeScore: 31,
    playerActuals: {
      'Jared Goff': { actualPropValue: 286, actualPpr: 25.8 },
      'Jahmyr Gibbs': { actualPropValue: 0, actualPpr: 0.0 },
      'Amon-Ra St. Brown': { actualPropValue: 10, actualPpr: 25.2 },
    },
  },
  {
    gameId: '2026_14_LAC_LV',
    awayScore: 41,
    homeScore: 18,
    playerActuals: {
      'Brock Bowers': { actualPropValue: 55, actualPpr: 8.5 },
      'Ashton Jeanty': { actualPropValue: 54, actualPpr: 12.5 },
      'Justin Herbert': { actualPropValue: 272, actualPpr: 32.6 },
    },
  },
  {
    gameId: '2026_14_LAR_SF',
    awayScore: 12,
    homeScore: 27,
    playerActuals: {
      'Christian McCaffrey': { actualPropValue: 106, actualPpr: 13.6 },
      'George Kittle': { actualPropValue: 20, actualPpr: 11.0 },
      'Blake Corum': { actualPropValue: 93, actualPpr: 12.1 },
    },
  },
  {
    gameId: '2026_14_NYG_SEA',
    awayScore: 10,
    homeScore: 38,
    playerActuals: {
      'Sam Darnold': { actualPropValue: 234, actualPpr: 29.4 },
      'Jaxon Smith-Njigba': { actualPropValue: 171, actualPpr: 42.1 },
      'Malik Nabers': { actualPropValue: 66, actualPpr: 13.6 },
    },
  },
  {
    gameId: '2026_14_BUF_GB',
    awayScore: 40,
    homeScore: 37,
    playerActuals: {
      'Josh Allen': { actualPropValue: 49, actualPpr: 35.1 },
      'Jordan Love': { actualPropValue: 3, actualPpr: 29.3 },
      'Josh Jacobs': { actualPropValue: 76, actualPpr: 13.6 },
    },
  },
];

export function applyVerifiedWeek14SundayActuals(
  state: AdminAnalysisLedgerState
): AdminAnalysisLedgerState {
  for (const rec of VERIFIED_WEEK14_SUNDAY_ACTUALS) {
    gradeSnapshotGame(
      state.v1Snapshot,
      rec.gameId,
      rec.awayScore,
      rec.homeScore,
      rec.playerActuals
    );
    gradeSnapshotGame(
      state.v2Snapshot,
      rec.gameId,
      rec.awayScore,
      rec.homeScore,
      rec.playerActuals
    );
  }

  state.gameComparisons = buildGameComparisonRows(state.v1Snapshot, state.v2Snapshot);

  const nowIso = '2026-12-14T23:20:00.000Z';
  const sundayTakeaways: RunningTakeawayEntry[] = [
    {
      takeawayId: 'tk-w14-sun-prop-over-bias-skew',
      season: state.season,
      week: state.week,
      gameId: null,
      domainGroup: 'CALIBRATION_MATH',
      category: 'PROP_VARIANCE_CALIBRATION',
      changeCommitStage: 'W14_TNF_POSTGAME_V2',
      severity: 'CRITICAL',
      title: 'Systematic Prop Over-Bias & Right-Skewed Mean vs Median Trap (V2 Overs 13-24 vs Unders 4-1)',
      observation:
        'Across 42 graded player props in 14 completed Week 14 games, V1 picked 40/42 Overs (13-27, 32.5% win) and V2 picked 37/42 Overs (13-24, 35.1% win). Meanwhile, V2 Unders went 4-1 (80.0%: Aaron Jones, Tommy DeVito, Breece Hall, Malik Nabers). Excluding 2 late DNPs, fantasy projections carried +2.44 PPR upward mean bias (MAE 8.64 PPR).',
      rootCause:
        'Using additive arithmetic mean projections against sportsbook median lines ignores right-skewed NFL yardage distributions (mean > median by ~6–11%) and insufficient shrinkage toward efficient closing book priors.',
      quantEvidence:
        'Player Props finished -47.87u (14-28, Brier 0.3762) in V1 vs -10.48u (17-25, Brier 0.2702) in V2. Mean signed fantasy residual (actual - V2 proj) excluding DNPs = -2.44 PPR across 40 active players.',
      actionRule:
        'Model sportsbook props against distributional MEDIANS rather than unconstrained means, increase market-prior shrinkage from 35% to 55–65% on yardage props, and require higher edge thresholds on Overs.',
      v1VsV2Verdict: 'V2_PARTIAL_FIX_REQUIRE_MEDIAN_CONVERSION',
      tags: ['prop_over_bias', 'median_vs_mean', 'market_prior_shrinkage', 'week14_sunday', 'brier'],
      affectedFeatures: ['marketPriorShrinkage', 'empiricalPropStdDev'],
      affectedModules: ['nflSlateLedgerEngine.ts', 'adminComparisonLedgerEngine.ts'],
      predictabilityDelta: {
        brierDelta: -0.106,
        maeDeltaPpr: -0.1,
        summary: 'Prop Brier improved from 0.3762 (V1) to 0.2702 (V2), but Over skew remains uncalibrated.',
      },
      profitabilityDelta: {
        unitsSavedOrGained: 37.39,
        roiDeltaPct: 3.7,
        summary: 'V2 Prop shrinkage + cap saved +37.39u (-10.48u vs -47.87u V1), still net negative due to 37/42 Over bias.',
      },
      status: 'OPEN',
      createdBy: 'postgame-quantitative-auditor',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
    {
      takeawayId: 'tk-w14-sun-late-inactive-qb-rb',
      season: state.season,
      week: state.week,
      gameId: '2026_14_IND_PHI',
      domainGroup: 'DATA_PIPELINE',
      category: 'INJURY_DATA_INTEGRITY',
      changeCommitStage: 'W14_PREKICK_OPS',
      severity: 'CRITICAL',
      title: 'Pre-Kickoff QB/RB Inactive Exposure: Hurts Out (IND 27-0 PHI) & Swift/Gibbs DNP',
      observation:
        'PHI played Joe Milton III & Tanner McKee instead of Jalen Hurts and suffered a 27-0 shutout (Saquon Barkley 43 yds, DeVonta Smith 0 rec), costing -8.66u in V1 and -2.33u in V2 on 0-6 PHI sweeps. D\'Andre Swift (CHI knee) and Jahmyr Gibbs (DET ankle) were inactive, producing automatic prop losses and -17.8 / -20.7 PPR errors.',
      rootCause:
        'Static Thu/Sat baseline snapshots were not overwritten with Sunday T-90m official inactive wire before kickoff lock in the static comparison archive.',
      quantEvidence:
        'Removing just Swift & Gibbs DNPs lifts V2 active prop hit rate from 17-25 (40.5%) to 17-23 (42.5%) and cuts fantasy MAE from 9.14 PPR to 8.64 PPR; IND@PHI alone cost 6/6 losses.',
      actionRule:
        'Never grade or deploy Sunday slate positions after T-90m without running automated /api/cron/pre-kickoff-refresh inactive substitution on starting QB and Questionable RBs.',
      v1VsV2Verdict: 'OPERATIONAL_T90_GATE_CRITICAL',
      tags: ['t90_inactives', 'qb_downgrade', 'jalen_hurts', 'dandre_swift', 'jahmyr_gibbs'],
      affectedFeatures: ['injuryCascadeWeight', 'olPbwrWeight'],
      affectedModules: ['preGameVerificationEngine.ts', 'preKickoffRefreshEngine.ts'],
      predictabilityDelta: {
        maeDeltaPpr: -0.5,
        summary: '2 late DNPs added +0.50 PPR MAE drag across 42 graded players.',
      },
      profitabilityDelta: {
        unitsSavedOrGained: 6.33,
        summary: 'V2 correlation cap contained IND@PHI damage (+6.33u saved vs V1 -8.66u).',
      },
      status: 'OPEN',
      createdBy: 'postgame-quantitative-auditor',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
    {
      takeawayId: 'tk-w14-sun-v2-sizing-risk-control',
      season: state.season,
      week: state.week,
      gameId: null,
      domainGroup: 'PORTFOLIO_RISK',
      category: 'PORTFOLIO_CORRELATION',
      changeCommitStage: 'W14_TNF_POSTGAME_V2',
      severity: 'HIGH',
      title: 'V2 Empirical Sigma & 4.5u Correlation Cap Cut Loss -79% (-52.91u -> -11.13u) & Brier -0.0542',
      observation:
        'Across all 14 completed Week 14 games (84 bets), V2 Weekend Reanalysis beat V1 head-to-head in 9 of 14 matchups, improving record from 34-49-1 to 39-44-1, cutting Kelly drawdown from -52.91u (-27.4% ROI) to -11.13u (-20.7% ROI), and dropping Brier Score from 0.3006 to 0.2464.',
      rootCause:
        'V1 uncapped prop Kelly sizing risked 126.0u across 42 props (3.0u max/prop on synthetic 22yd stdDevs) while V2 enforced empirical prop variance and <= 4.5u/game same-game correlation limits (30.53u risked on props).',
      quantEvidence:
        '14-Game V1: 34-49-1, -19.68u flat, -52.91u Kelly on 193.15u risked, Brier 0.3006. 14-Game V2: 39-44-1, -10.22u flat, -11.13u Kelly on 53.67u risked, Brier 0.2464 (-18.0% Brier reduction).',
      actionRule:
        'Permanently preserve V2 empirical stdDev inflation, 1.5u prop Kelly cap, and 4.5u game-level correlation cap in Challenger shadow evaluations.',
      v1VsV2Verdict: 'V2_OUTPERFORMED (+41.78u SAVED)',
      tags: ['correlation_cap', 'empirical_sigma', 'brier', 'v2_outperformed', 'week14_sunday'],
      affectedFeatures: ['empiricalPropStdDev', 'correlationCapWeight'],
      affectedModules: ['adminComparisonLedgerEngine.ts', 'modelGovernanceEngine.ts'],
      predictabilityDelta: {
        brierDelta: -0.0542,
        maeDeltaPpr: -0.15,
        summary: 'V2 Brier 0.2464 vs V1 0.3006 (-0.0542 improvement across 84 graded markets).',
      },
      profitabilityDelta: {
        unitsSavedOrGained: 41.78,
        roiDeltaPct: 6.7,
        summary: 'V2 saved +41.78 Kelly units (-11.13u vs -52.91u V1) across 14 completed games.',
      },
      status: 'ADOPTED_IN_MODEL',
      createdBy: 'postgame-quantitative-auditor',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
    {
      takeawayId: 'tk-w14-sun-point-spreads-edge',
      season: state.season,
      week: state.week,
      gameId: '2026_14_LAR_SF',
      domainGroup: 'FEATURE_WEIGHTS',
      category: 'FEATURE_PREDICTABILITY_ROI',
      changeCommitStage: 'W14_TNF_POSTGAME_V2',
      severity: 'HIGH',
      title: 'Point Spreads Positive ROI in Both V1 (8-6, +3.22u) & V2 (9-5, +2.59u / +34.3% ROI)',
      observation:
        'Among all 4 betting markets in Week 14, Point Spread was the only profitable market across the 14 completed games: V1 went 8-6 (+3.22u, +18.7% ROI) and V2 improved hit rate to 9-5 (+2.59u on 7.55u risked = +34.3% ROI), highlighted by V2 flipping LAR@SF to SF -6 (27-12) and UNDER 46.5 (39).',
      rootCause:
        'Team-level trench health, OL/DL disparity, and Robert Saleh/DC injury cascade pricing hold cleaner signal-to-noise ratio than single-player yardage props or high-variance dogs on ML.',
      quantEvidence:
        'V2 14-Game Market Split: Point Spread 9-5 (+2.59u, +34.3% ROI); Moneyline 6-8 (-1.42u); Game Total 7-6-1 (-1.82u); Player Props 17-25 (-10.48u).',
      actionRule:
        'Allocate primary model confidence and Kelly budget toward Point Spreads while gating Moneyline underdogs and Over props behind stricter probability calibration.',
      v1VsV2Verdict: 'V2_SPREAD_9_5_POSITIVE_ROI',
      tags: ['point_spread', 'roi', 'lar_sf_flip', 'trench_edge', 'week14_sunday'],
      affectedFeatures: ['olYbcWeight', 'olPbwrWeight', 'dcSchemeInjuryDampener'],
      affectedModules: ['nflSlateLedgerEngine.ts', 'adminComparisonLedgerEngine.ts'],
      predictabilityDelta: {
        brierDelta: -0.0029,
        summary: 'V2 Spread Brier 0.2403 vs V1 0.2432; Spread win rate 64.3% (9-5).',
      },
      profitabilityDelta: {
        unitsSavedOrGained: 2.59,
        roiDeltaPct: 15.6,
        summary: 'V2 Spreads +34.3% ROI vs V1 Spreads +18.7% ROI on completed 14-game slate.',
      },
      status: 'OPEN',
      createdBy: 'postgame-quantitative-auditor',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
    {
      takeawayId: 'tk-w14-sun-game-script-tails',
      season: state.season,
      week: state.week,
      gameId: '2026_14_NO_CAR',
      domainGroup: 'FEATURE_WEIGHTS',
      category: 'RB_TIMESHARE_USAGE',
      changeCommitStage: 'W14_TNF_POSTGAME_V2',
      severity: 'MEDIUM',
      title: 'Blowout Game-Script & Red-Zone Concentration Tail Risk (JSN 42.1 / Hubbard 39.5 vs Bijan 32 / Henry 26)',
      observation:
        'Four blowouts/shootouts (CAR 52-35 NO, LAC 41-18 LV, SEA 38-10 NYG, BUF 40-37 GB) drove massive upside tails (JSN 42.1 PPR, Hubbard 39.5 PPR, Allen 35.1 PPR, Herbert 32.6 PPR) while trailing/crowded-box RBs (Bijan 32 rush+rec, Derrick Henry 26 rush yds, Kamara 5 yds) fell well short of yardage props.',
      rootCause:
        'Symmetric Normal prop distributions underestimate negative RB rushing kurtosis when a team trails early (ATL 0-17 vs CLE, BAL trailing TB, LV trailing LAC).',
      quantEvidence:
        'Trailing/losing-team RB props (Bijan 32 vs 112.5, Henry 26 vs 88.5, Barkley 43 vs 96.5, Jeanty 54 vs 76.5, Wright 21 vs 52.5, Hall 41 vs 71.5) went 1-5 on Overs; winning lead RBs Taylor (107) and Hubbard (174) crushed Overs.',
      actionRule:
        'Couple RB rushing-yard distributions with simulated negative game-script tail risk (Student-t / skewed mixture) in shadow model v5.1.0.',
      v1VsV2Verdict: 'SHADOW_TAIL_MODEL_CANDIDATE',
      tags: ['rb_variance', 'game_script', 'student_t_tails', 'week14_sunday'],
      affectedFeatures: ['rbYacoWeight', 'paceWeight'],
      affectedModules: ['nflSlateLedgerEngine.ts'],
      predictabilityDelta: {
        summary: 'Right-tail and left-tail RB outcomes exceeded 1.8 sigma in 6 of 14 Week 14 games.',
      },
      profitabilityDelta: {
        summary: 'Reducing negative-script RB Over exposure targets +6.5u prop recovery per slate.',
      },
      status: 'TESTING',
      createdBy: 'postgame-quantitative-auditor',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
  ];

  const existingIds = new Set(state.runningTakeaways.map((t) => t.takeawayId));
  const freshTakeaways = sundayTakeaways.filter((t) => !existingIds.has(t.takeawayId));
  if (freshTakeaways.length > 0) {
    state.runningTakeaways = [...freshTakeaways, ...state.runningTakeaways];
  }
  state.lastUpdatedAtIso = nowIso;
  return state;
}

export const VERIFIED_WEEK14_MNF_ACTUAL: VerifiedGameActualRecord = {
  gameId: '2026_14_PIT_JAX',
  awayScore: 9,
  homeScore: 27,
  playerActuals: {
    'Trevor Lawrence': { actualPropValue: 175, actualPpr: 9.0 },
    'Brian Thomas Jr.': { actualPropValue: 10, actualPpr: 2.0 },
    'Pat Freiermuth': { actualPropValue: 4, actualPpr: 9.2 },
  },
};

export function applyVerifiedWeek14MnfActual(
  state: AdminAnalysisLedgerState
): AdminAnalysisLedgerState {
  gradeSnapshotGame(
    state.v1Snapshot,
    VERIFIED_WEEK14_MNF_ACTUAL.gameId,
    VERIFIED_WEEK14_MNF_ACTUAL.awayScore,
    VERIFIED_WEEK14_MNF_ACTUAL.homeScore,
    VERIFIED_WEEK14_MNF_ACTUAL.playerActuals
  );
  gradeSnapshotGame(
    state.v2Snapshot,
    VERIFIED_WEEK14_MNF_ACTUAL.gameId,
    VERIFIED_WEEK14_MNF_ACTUAL.awayScore,
    VERIFIED_WEEK14_MNF_ACTUAL.homeScore,
    VERIFIED_WEEK14_MNF_ACTUAL.playerActuals
  );
  state.gameComparisons = buildGameComparisonRows(state.v1Snapshot, state.v2Snapshot);

  const nowIso = '2026-12-17T22:45:00.000Z';
  const bootstrapTakeaway: RunningTakeawayEntry = {
    takeawayId: 'tk-w14-complete-v3-bootstrap-promotion',
    season: state.season,
    week: state.week,
    gameId: '2026_14_PIT_JAX',
    domainGroup: 'CALIBRATION_MATH',
    category: 'MODEL_WEIGHT_PROMOTION',
    changeCommitStage: 'W14_TNF_POSTGAME_V2',
    severity: 'CRITICAL',
    title: 'Week 14 Final 15/15 (MNF PIT 9–27 JAX): Bootstrap Override Promoted V3 (v5.1.0-w14-calibrated)',
    observation:
      'MNF finished JAX 27, PIT 9 in steady rain (V2 won +1.21u vs V1 -5.79u, Brier 0.2147 vs 0.2854). Final 15-game Week 14 audit settled V1 at 37-52-1 (-58.70u, Brier 0.2996) and V2 at 41-48-1 (-9.92u, Brier 0.2442, +48.78u saved). Exercised one-time bootstrap override of 4-week cooldown to deploy 8 structural fixes into V3 ahead of Week 15 while keeping V1 & V2 live in parallel.',
    rootCause:
      'Week 14 exposed 8 clear structural flaws: right-skewed prop Over bias, missing deadzone thresholds, un-anchored extreme ML underdogs, compressed total/spread stdDevs, +2.44 PPR TD inflation, missing game-script RB/QB coupling, under-weighted rain/wind totals drag, and un-discounted Questionable players.',
    quantEvidence:
      'Full 15-Game Week 14: V1 37-52-1 (-58.70u, Brier 0.2996) -> V2 41-48-1 (-9.92u, Brier 0.2442). V3 Week 15 calibration shrinks prop Over skew, adds 13.6/13.8 game stdDevs, and tracks V1/V2/V3 side-by-side.',
    actionRule:
      'Track V1, V2, and V3 simultaneously on Week 15 (16 games) and Week 16 before lifting standard 4-week governance cooldown lock.',
    v1VsV2Verdict: 'BOOTSTRAP_V3_CALIBRATED_PROMOTED',
    tags: ['v3_bootstrap', 'w14_mnf_final', 'structural_fixes', 'median_props', 'week15_ready'],
    affectedFeatures: ['marketPriorShrinkage', 'weatherWindWeight', 'injuryCascadeWeight'],
    affectedModules: ['modelGovernanceEngine.ts', 'week15MultiModelEngine.ts', 'adminComparisonLedgerEngine.ts'],
    predictabilityDelta: {
      brierDelta: -0.0554,
      maeDeltaPpr: -0.18,
      summary: '15-game Week 14 V2 beat V1 by -0.0554 Brier (-0.2442 vs 0.2996); V3 fixes target further -0.025 Brier in Week 15.',
    },
    profitabilityDelta: {
      unitsSavedOrGained: 48.78,
      roiDeltaPct: 10.5,
      summary: 'V2 saved +48.78u across 15 Week 14 games; V3 deadzone + Over-bias fix projected to swing prop pool net positive.',
    },
    status: 'ADOPTED_IN_MODEL',
    createdBy: 'bootstrap-governance-override',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  if (!state.runningTakeaways.some((t) => t.takeawayId === bootstrapTakeaway.takeawayId)) {
    state.runningTakeaways = [bootstrapTakeaway, ...state.runningTakeaways];
  }
  state.lastUpdatedAtIso = nowIso;
  return state;
}
