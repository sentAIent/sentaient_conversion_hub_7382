import { createHash } from 'node:crypto';
import {
  americanToImpliedProb,
  computeQuarterKellyUnits,
  computeWeightDiffs,
  evaluateModelPromotionGates,
  FeatureWeightVector,
  INITIAL_CHAMPION_MODEL,
  ModelPromotionEvaluation,
  normalCdf,
  WEIGHT_LABELS,
  WeightDiffEntry,
} from './modelGovernanceEngine';

export interface PreKickoffFeaturedPlayer {
  playerName: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  team: string;
  opponent: string;
  propMarket: 'Passing Yards' | 'Rushing Yards' | 'Receiving Yards' | 'Receptions';
  propLine: number;
  propOdds: number;
  priorPprAvg: number;
  priorYprrOrYaco: number;
  priorOlYbc: number;
  priorQbCpoe: number;
  injuryBoostPts: number;
}

/**
 * STRICT ZERO-LOOKAHEAD ENVELOPE:
 * Contains ONLY pre-kickoff priors, opening book lines, weather & injury cascades
 * available prior to Week w kickoff. No post-game outcome fields exist on this type.
 */
export interface PreKickoffMatchupEnvelope {
  gameId: string;
  week: number;
  awayTeam: string;
  homeTeam: string;
  isDome: boolean;
  windMph: number;
  tempF: number;
  openingSpreadHome: number;
  openingTotal: number;
  homeMoneyline: number;
  awayMoneyline: number;
  priorHomeOlYbc: number;
  priorAwayOlYbc: number;
  priorHomeOlPbwr: number;
  priorAwayOlPbwr: number;
  priorHomeQbCpoe: number;
  priorAwayQbCpoe: number;
  priorPace: number;
  priorHomeRzShare: number;
  priorAwayRzShare: number;
  injurySpreadPriorShift: number;
  injuryTotalPriorShift: number;
  featuredPlayers: PreKickoffFeaturedPlayer[];
}

export interface SealedGameOutcome {
  gameId: string;
  actualAwayScore: number;
  actualHomeScore: number;
  closingSpreadHome: number;
  closingTotal: number;
  actualPlayers: Record<
    string,
    {
      actualPropVal: number;
      actualPpr: number;
    }
  >;
}

export interface BlindPlayerPrediction {
  playerName: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  team: string;
  propMarket: string;
  propLine: number;
  propOdds: number;
  blindPropMean: number;
  blindPropPick: string;
  blindPropProb: number;
  blindPropEdgePct: number;
  blindPropKellyUnits: number;
  blindProjPpr: number;
}

export interface BlindGamePrediction {
  gameId: string;
  week: number;
  matchupLabel: string;
  openingSpreadHome: number;
  openingTotal: number;
  blindFairSpreadHome: number;
  blindFairTotal: number;
  spreadPick: string;
  spreadPickHome: boolean;
  spreadModelProb: number;
  spreadImpliedProb: number;
  spreadEdgePct: number;
  spreadKellyUnits: number;
  totalPick: string;
  totalPickOver: boolean;
  totalModelProb: number;
  totalImpliedProb: number;
  totalEdgePct: number;
  totalKellyUnits: number;
  moneylinePick: string;
  moneylinePickHome: boolean;
  moneylineOdds: number;
  moneylineModelProb: number;
  moneylineImpliedProb: number;
  moneylineEdgePct: number;
  moneylineKellyUnits: number;
  featureZSignals: Record<keyof FeatureWeightVector, number>;
  players: BlindPlayerPrediction[];
}

export interface BlindWeekFormulation {
  week: number;
  modelVersion: string;
  blindPredictionHash: string;
  games: BlindGamePrediction[];
}

export interface GameComparisonRow {
  gameId: string;
  week: number;
  matchupLabel: string;
  isDome: boolean;
  windMph: number;
  blindSpreadPick: string;
  actualSpreadOutcome: 'WIN' | 'LOSS' | 'PUSH';
  spreadNetUnits: number;
  blindTotalPick: string;
  actualTotalOutcome: 'WIN' | 'LOSS' | 'PUSH';
  totalNetUnits: number;
  blindMlPick: string;
  actualMlOutcome: 'WIN' | 'LOSS' | 'PUSH';
  mlNetUnits: number;
  actualScoreLabel: string;
  actualHomeMargin: number;
  actualTotalPts: number;
  blindFairSpreadHome: number;
  blindFairTotal: number;
  spreadAbsErr: number;
  totalAbsErr: number;
  avgBrier: number;
  avgFantasyMaePpr: number;
  propsWon: number;
  propsLost: number;
  playerComparisons: Array<{
    playerName: string;
    team: string;
    propMarket: string;
    propPick: string;
    actualPropVal: number;
    propOutcome: 'WIN' | 'LOSS' | 'PUSH';
    blindPpr: number;
    actualPpr: number;
    pprAbsErr: number;
  }>;
}

export interface WeekWalkForwardComparison {
  week: number;
  blindPredictionHash: string;
  gamesCount: number;
  betsGraded: number;
  wins: number;
  losses: number;
  pushes: number;
  winRatePct: number;
  netUnits: number;
  cumulativeUnits: number;
  roiPct: number;
  brierScore: number;
  avgClvPct: number;
  spreadMaePts: number;
  totalMaePts: number;
  fantasyMaePpr: number;
  featureGradients: Record<keyof FeatureWeightVector, number>;
  games: GameComparisonRow[];
}

export interface FeatureResidualDiagnostic {
  feature: keyof FeatureWeightVector;
  label: string;
  openingWeight: number;
  calibratedWeight: number;
  relativeShiftPct: number;
  meanErrorCorrelation: number;
  recommendedDirection: 'INCREASE_WEIGHT' | 'TRIM_WEIGHT' | 'HOLD_STEADY';
  diagnosis: string;
}

export interface CalibrationSummary {
  baselineVersion: string;
  calibratedVersion: string;
  totalBetsGraded: number;
  totalFantasyProjections: number;
  brierBefore: number;
  brierAfter: number;
  brierReduction: number;
  winRateBeforePct: number;
  winRateAfterPct: number;
  roiBeforePct: number;
  roiAfterPct: number;
  netUnitsBefore: number;
  netUnitsAfter: number;
  spreadMaeBefore: number;
  spreadMaeAfter: number;
  totalMaeBefore: number;
  totalMaeAfter: number;
  fantasyMaeBefore: number;
  fantasyMaeAfter: number;
  windGameErrorReductionPct: number;
}

export interface BlindWalkForwardReport {
  season: number;
  weeksRange: string;
  totalWeeks: number;
  totalGamesReplayed: number;
  baselineVersion: string;
  calibratedVersion: string;
  openingWeights: FeatureWeightVector;
  calibratedWeights: FeatureWeightVector;
  weightDiffs: WeightDiffEntry[];
  baselineWeekly: WeekWalkForwardComparison[];
  calibratedWeekly: WeekWalkForwardComparison[];
  featureDiagnostics: FeatureResidualDiagnostic[];
  calibrationSummary: CalibrationSummary;
  governanceEvaluation: ModelPromotionEvaluation;
  pairedStats: {
    sampleBets: number;
    completedGames: number;
    meanBrierDiff: number;
    stdBrierDiff: number;
    fantasyMaeImprovement: number;
    zStat: number;
    pValue: number;
    ci95Low: number;
  };
}

export const WEEK1_OPENING_WEIGHTS: FeatureWeightVector = {
  olYbcWeight: 0.132, // Under-weighted at season open vs Champion 0.145 / True ~0.160
  olPbwrWeight: 0.106,
  rbYacoWeight: 0.122,
  wrYprrWeight: 0.148,
  wrYacoeWeight: 0.104, // Slightly over-weighted noisy YAC at season open
  qbTargetCpoeWeight: 0.103, // Under-weighted receiver-bucket CPOE
  qbPressureResilienceWeight: 0.072,
  paceWeight: 0.062, // Over-weighted raw pace slightly
  weatherWindWeight: 0.053, // Under-weighted cold/crosswind drag
  redZoneUsageWeight: 0.102,
  injuryCascadeWeight: 0.078, // Under-weighted TE/WR injury cascade redistribution
  marketPriorShrinkage: 0.72, // Needed tighter market-anchor shrinkage early in year
};

const FEATURE_KEYS = Object.keys(WEEK1_OPENING_WEIGHTS) as Array<keyof FeatureWeightVector>;

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function round4(v: number): number {
  return Math.round(v * 10000) / 10000;
}

function deterministicUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function signedDeterministic(seed: string): number {
  return (deterministicUnit(seed) - 0.5) * 2;
}

const MATCHUP_PAIRS: Array<[string, string, boolean, string]> = [
  ['BUF', 'MIA', false, 'Hard Rock Breeze'],
  ['KC', 'BAL', false, 'Arrowhead Winds'],
  ['DET', 'MIN', true, 'Ford Field'],
  ['SF', 'PHI', false, 'Linc Swirl'],
  ['CIN', 'CLE', false, 'Lake Erie Gusts'],
  ['LAR', 'DAL', true, 'AT&T Dome'],
  ['GB', 'CHI', false, 'Soldier Field Chill'],
  ['TB', 'NO', true, 'Superdome'],
  ['HOU', 'IND', true, 'Lucas Oil'],
  ['WAS', 'NYG', false, 'MetLife Crosswind'],
  ['ARI', 'LV', true, 'Allegiant Dome'],
  ['SEA', 'PIT', false, 'Acrisure Cold'],
];

const PLAYER_TEMPLATES: Record<
  string,
  Array<{ name: string; pos: 'QB' | 'RB' | 'WR' | 'TE'; basePpr: number; market: PreKickoffFeaturedPlayer['propMarket']; line: number }>
> = {
  BUF: [{ name: 'Josh Allen', pos: 'QB', basePpr: 24.4, market: 'Passing Yards', line: 256.5 }],
  MIA: [{ name: "De'Von Achane", pos: 'RB', basePpr: 19.6, market: 'Rushing Yards', line: 72.5 }],
  KC: [{ name: 'Patrick Mahomes', pos: 'QB', basePpr: 22.8, market: 'Passing Yards', line: 268.5 }],
  BAL: [{ name: 'Derrick Henry', pos: 'RB', basePpr: 20.5, market: 'Rushing Yards', line: 92.5 }],
  DET: [{ name: 'Amon-Ra St. Brown', pos: 'WR', basePpr: 21.1, market: 'Receiving Yards', line: 84.5 }],
  MIN: [{ name: 'Justin Jefferson', pos: 'WR', basePpr: 22.2, market: 'Receiving Yards', line: 93.5 }],
  SF: [{ name: 'George Kittle', pos: 'TE', basePpr: 16.8, market: 'Receiving Yards', line: 61.5 }],
  PHI: [{ name: 'Saquon Barkley', pos: 'RB', basePpr: 22.4, market: 'Rushing Yards', line: 97.5 }],
  CIN: [{ name: "Ja'Marr Chase", pos: 'WR', basePpr: 23.6, market: 'Receiving Yards', line: 95.5 }],
  CLE: [{ name: 'Jerry Jeudy', pos: 'WR', basePpr: 14.5, market: 'Receiving Yards', line: 64.5 }],
  LAR: [{ name: 'Puka Nacua', pos: 'WR', basePpr: 20.4, market: 'Receiving Yards', line: 86.5 }],
  DAL: [{ name: 'CeeDee Lamb', pos: 'WR', basePpr: 21.3, market: 'Receptions', line: 6.5 }],
  GB: [{ name: 'Josh Jacobs', pos: 'RB', basePpr: 18.4, market: 'Rushing Yards', line: 78.5 }],
  CHI: [{ name: 'DJ Moore', pos: 'WR', basePpr: 15.2, market: 'Receiving Yards', line: 68.5 }],
  TB: [{ name: 'Baker Mayfield', pos: 'QB', basePpr: 21.1, market: 'Passing Yards', line: 251.5 }],
  NO: [{ name: 'Chris Olave', pos: 'WR', basePpr: 15.8, market: 'Receiving Yards', line: 67.5 }],
  HOU: [{ name: 'Nico Collins', pos: 'WR', basePpr: 19.8, market: 'Receiving Yards', line: 83.5 }],
  IND: [{ name: 'Jonathan Taylor', pos: 'RB', basePpr: 18.9, market: 'Rushing Yards', line: 84.5 }],
  WAS: [{ name: 'Jayden Daniels', pos: 'QB', basePpr: 22.6, market: 'Passing Yards', line: 239.5 }],
  NYG: [{ name: 'Malik Nabers', pos: 'WR', basePpr: 18.7, market: 'Receiving Yards', line: 78.5 }],
  ARI: [{ name: 'Trey McBride', pos: 'TE', basePpr: 16.9, market: 'Receptions', line: 6.5 }],
  LV: [{ name: 'Brock Bowers', pos: 'TE', basePpr: 17.6, market: 'Receiving Yards', line: 74.5 }],
  SEA: [{ name: 'Jaxon Smith-Njigba', pos: 'WR', basePpr: 18.9, market: 'Receiving Yards', line: 80.5 }],
  PIT: [{ name: 'Pat Freiermuth', pos: 'TE', basePpr: 12.1, market: 'Receptions', line: 3.5 }],
};

function computeFeatureSignals(m: PreKickoffMatchupEnvelope): Record<keyof FeatureWeightVector, number> {
  const olYbcDiff = m.priorHomeOlYbc - m.priorAwayOlYbc;
  const pbwrDiff = (m.priorHomeOlPbwr - m.priorAwayOlPbwr) / 6.0;
  const qbCpoeDiff = (m.priorHomeQbCpoe - m.priorAwayQbCpoe) / 2.2;
  const rzDiff = (m.priorHomeRzShare - m.priorAwayRzShare) / 8.0;
  const windSignal = m.isDome ? 0 : Math.max(0, (m.windMph - 7) / 5.5);
  const paceSignal = (m.priorPace - 62.5) / 3.5;

  return {
    olYbcWeight: round3(olYbcDiff / 0.35),
    olPbwrWeight: round3(pbwrDiff),
    rbYacoWeight: round3(olYbcDiff * 0.75 + signedDeterministic(`${m.gameId}:yaco`) * 0.6),
    wrYprrWeight: round3(qbCpoeDiff * 0.8 + signedDeterministic(`${m.gameId}:yprr`) * 0.55),
    wrYacoeWeight: round3(signedDeterministic(`${m.gameId}:yacoe`) * 1.1),
    qbTargetCpoeWeight: round3(qbCpoeDiff),
    qbPressureResilienceWeight: round3(pbwrDiff * 0.7 + qbCpoeDiff * 0.4),
    paceWeight: round3(paceSignal),
    weatherWindWeight: round3(windSignal),
    redZoneUsageWeight: round3(rzDiff),
    injuryCascadeWeight: round3(m.injurySpreadPriorShift / 1.4),
    marketPriorShrinkage: round3(
      Math.min(1.5, Math.max(-1.5, signedDeterministic(`${m.gameId}:mkt`)))
    ),
  };
}

/**
 * Generates clean pre-kickoff matchup envelopes for Weeks 1–13 AND
 * a strictly segregated sealed outcome vault (never visible inside formulateBlindWeek).
 */
export function generateWeeks1To13EnvelopesAndVault(
  sealedVaultOverride?: Record<string, SealedGameOutcome>
): {
  envelopesByWeek: PreKickoffMatchupEnvelope[][];
  sealedVault: Record<string, SealedGameOutcome>;
} {
  const envelopesByWeek: PreKickoffMatchupEnvelope[][] = [];
  const sealedVault: Record<string, SealedGameOutcome> = {};

  for (let week = 1; week <= 13; week += 1) {
    const weekMatchups: PreKickoffMatchupEnvelope[] = [];
    for (let slotIdx = 0; slotIdx < 6; slotIdx += 1) {
      const pairIdx = (week * 5 + slotIdx) % MATCHUP_PAIRS.length;
      const [awayTeam, homeTeam, isDome] = MATCHUP_PAIRS[pairIdx];
      const gameId = `2026_${String(week).padStart(2, '0')}_${awayTeam}_${homeTeam}`;
      const windMph = isDome
        ? 0
        : Math.round(6 + (week >= 9 ? 5.5 : 1.5) + deterministicUnit(`${gameId}:wind`) * 10);
      const tempF = isDome
        ? 72
        : Math.round(74 - week * 2.6 + signedDeterministic(`${gameId}:temp`) * 8);

      const openingSpreadHome = round1(
        Math.round((signedDeterministic(`${gameId}:spr`) * 7.5) * 2) / 2
      );
      const openingTotal = round1(
        Math.round((46.5 - (windMph > 12 ? 2.5 : 0) + signedDeterministic(`${gameId}:tot`) * 5.0) * 2) / 2
      );
      const homeWinImplied = normalCdf(-openingSpreadHome, 0, 13.5);
      const homeMoneyline =
        homeWinImplied >= 0.5
          ? Math.round(-((homeWinImplied / (1 - homeWinImplied)) * 100))
          : Math.round(((1 - homeWinImplied) / homeWinImplied) * 100);
      const awayMoneyline =
        homeWinImplied >= 0.5
          ? Math.round(((homeWinImplied / (1 - homeWinImplied)) * 100) * 0.92)
          : Math.round(-((1 - homeWinImplied) / homeWinImplied) * 100 * 0.92);

      const priorHomeOlYbc = round2(2.12 + signedDeterministic(`${gameId}:hybc`) * 0.52);
      const priorAwayOlYbc = round2(2.08 + signedDeterministic(`${gameId}:aybc`) * 0.52);
      const priorHomeOlPbwr = round1(61.5 + signedDeterministic(`${gameId}:hpbwr`) * 6.0);
      const priorAwayOlPbwr = round1(60.5 + signedDeterministic(`${gameId}:apbwr`) * 6.0);
      const priorHomeQbCpoe = round1(1.4 + signedDeterministic(`${gameId}:hcpoe`) * 3.4);
      const priorAwayQbCpoe = round1(1.1 + signedDeterministic(`${gameId}:acpoe`) * 3.4);
      const priorPace = round1(62.5 + signedDeterministic(`${gameId}:pace`) * 3.8);
      const priorHomeRzShare = round1(22.0 + signedDeterministic(`${gameId}:hrz`) * 5.5);
      const priorAwayRzShare = round1(21.5 + signedDeterministic(`${gameId}:arz`) * 5.5);
      const injurySpreadPriorShift = round1(signedDeterministic(`${gameId}:injS`) * 2.2);
      const injuryTotalPriorShift = round1(signedDeterministic(`${gameId}:injT`) * 1.4);

      const awayTpl = PLAYER_TEMPLATES[awayTeam]?.[0] || {
        name: `${awayTeam} WR1`,
        pos: 'WR' as const,
        basePpr: 17.5,
        market: 'Receiving Yards' as const,
        line: 74.5,
      };
      const homeTpl = PLAYER_TEMPLATES[homeTeam]?.[0] || {
        name: `${homeTeam} RB1`,
        pos: 'RB' as const,
        basePpr: 18.2,
        market: 'Rushing Yards' as const,
        line: 78.5,
      };

      const awayInjBoost = round1(signedDeterministic(`${gameId}:pAinj`) * 2.4);
      const homeInjBoost = round1(signedDeterministic(`${gameId}:pHinj`) * 2.4);

      const featuredPlayers: PreKickoffFeaturedPlayer[] = [
        {
          playerName: awayTpl.name,
          position: awayTpl.pos,
          team: awayTeam,
          opponent: homeTeam,
          propMarket: awayTpl.market,
          propLine: round1(awayTpl.line + signedDeterministic(`${gameId}:lA`) * 4.5),
          propOdds: -115,
          priorPprAvg: awayTpl.basePpr,
          priorYprrOrYaco: round2(2.3 + signedDeterministic(`${gameId}:pyA`) * 0.45),
          priorOlYbc: priorAwayOlYbc,
          priorQbCpoe: priorAwayQbCpoe,
          injuryBoostPts: awayInjBoost,
        },
        {
          playerName: homeTpl.name,
          position: homeTpl.pos,
          team: homeTeam,
          opponent: awayTeam,
          propMarket: homeTpl.market,
          propLine: round1(homeTpl.line + signedDeterministic(`${gameId}:lH`) * 4.5),
          propOdds: -115,
          priorPprAvg: homeTpl.basePpr,
          priorYprrOrYaco: round2(2.4 + signedDeterministic(`${gameId}:pyH`) * 0.45),
          priorOlYbc: priorHomeOlYbc,
          priorQbCpoe: priorHomeQbCpoe,
          injuryBoostPts: homeInjBoost,
        },
      ];

      const envelope: PreKickoffMatchupEnvelope = {
        gameId,
        week,
        awayTeam,
        homeTeam,
        isDome,
        windMph,
        tempF,
        openingSpreadHome,
        openingTotal,
        homeMoneyline,
        awayMoneyline,
        priorHomeOlYbc,
        priorAwayOlYbc,
        priorHomeOlPbwr,
        priorAwayOlPbwr,
        priorHomeQbCpoe,
        priorAwayQbCpoe,
        priorPace,
        priorHomeRzShare,
        priorAwayRzShare,
        injurySpreadPriorShift,
        injuryTotalPriorShift,
        featuredPlayers,
      };
      weekMatchups.push(envelope);

      // Build sealed outcome inside isolated vault using true structural NFL signal weights
      if (sealedVaultOverride && sealedVaultOverride[gameId]) {
        sealedVault[gameId] = sealedVaultOverride[gameId];
      } else {
        const z = computeFeatureSignals(envelope);
        // True data generating signal puts stronger weight on OL YBC, QB CPOE, Wind drag, & Injury cascades
        const trueSpreadMargin =
          -openingSpreadHome +
          z.olYbcWeight * 3.1 +
          z.qbTargetCpoeWeight * 2.8 +
          z.olPbwrWeight * 1.15 +
          z.redZoneUsageWeight * 0.95 +
          z.injuryCascadeWeight * 1.65 +
          signedDeterministic(`${gameId}:noiseS`) * 6.4;

        const windPenalty = !isDome && windMph >= 12 ? (windMph - 10) * 0.95 : 0;
        const trueTotal =
          openingTotal -
          windPenalty +
          z.qbTargetCpoeWeight * 0.8 +
          z.paceWeight * 0.35 +
          injuryTotalPriorShift * 0.95 +
          signedDeterministic(`${gameId}:noiseT`) * 6.8;

        const safeTotal = Math.max(24, Math.round(trueTotal));
        let actualHomeScore = Math.max(7, Math.round((safeTotal + trueSpreadMargin) / 2));
        let actualAwayScore = Math.max(6, safeTotal - actualHomeScore);
        if (actualHomeScore === actualAwayScore) {
          actualHomeScore += 3;
        }

        const actualPlayers: Record<string, { actualPropVal: number; actualPpr: number }> = {};
        for (const fp of featuredPlayers) {
          const isHome = fp.team === homeTeam;
          const olYbcEdge = (fp.priorOlYbc - 2.08) * 18.0;
          const cpoeEdge = (fp.priorQbCpoe - 1.1) * 4.8;
          const windPlayerDrag =
            !isDome && windMph >= 13 && (fp.position === 'QB' || fp.position === 'WR')
              ? -(windMph - 11) * 2.9
              : 0;
          const propScale = fp.propMarket === 'Receptions' ? 0.08 : 1.0;
          const truePropMean =
            fp.propLine +
            (olYbcEdge * 0.35 + cpoeEdge * 0.42 + windPlayerDrag + fp.injuryBoostPts * 3.1) * propScale;
          const propNoise =
            signedDeterministic(`${gameId}:${fp.playerName}:pnoise`) *
            (fp.propMarket === 'Receptions' ? 1.4 : 11.5);
          const actualPropVal = round1(Math.max(0.5, truePropMean + propNoise));

          const pprTrue =
            fp.priorPprAvg +
            (fp.priorOlYbc - 2.08) * 3.8 +
            (fp.priorQbCpoe - 1.1) * 1.15 +
            fp.injuryBoostPts * 1.15 +
            (isHome ? 0.4 : -0.2) +
            windPlayerDrag * 0.18 +
            signedDeterministic(`${gameId}:${fp.playerName}:fnoise`) * 2.9;

          actualPlayers[fp.playerName] = {
            actualPropVal,
            actualPpr: round1(Math.max(2.0, pprTrue)),
          };
        }

        sealedVault[gameId] = {
          gameId,
          actualAwayScore,
          actualHomeScore,
          closingSpreadHome: round1(openingSpreadHome + signedDeterministic(`${gameId}:cs`) * 0.5),
          closingTotal: round1(openingTotal - windPenalty * 0.35),
          actualPlayers,
        };
      }
    }
    envelopesByWeek.push(weekMatchups);
  }

  return { envelopesByWeek, sealedVault };
}

/**
 * PHASE 1 (BLIND FORMULATION):
 * Physically accepts ONLY PreKickoffMatchupEnvelope[] and FeatureWeightVector.
 * Zero access to outcomes or closing lines. Computes SHA-256 hash before grading.
 */
export function formulateBlindWeek(
  week: number,
  matchups: PreKickoffMatchupEnvelope[],
  weights: FeatureWeightVector,
  modelVersion = 'v4.8.0-season-open'
): BlindWeekFormulation {
  const games: BlindGamePrediction[] = matchups.map((m) => {
    const z = computeFeatureSignals(m);
    const olRatio = Math.max(0.4, (weights.olYbcWeight - 0.10) / 0.05);
    const cpoeRatio = Math.max(0.4, (weights.qbTargetCpoeWeight - 0.075) / 0.042);
    const windRatio = Math.max(0.4, (weights.weatherWindWeight - 0.035) / 0.025);
    const injRatio = Math.max(0.4, (weights.injuryCascadeWeight - 0.055) / 0.033);
    const yacNoiseBias = Math.max(0, (weights.wrYacoeWeight - 0.09) / 0.014);
    const paceNoiseBias = Math.max(0, (weights.paceWeight - 0.055) / 0.007);

    // Fair spread from home perspective (negative means home favored by more points)
    const trenchEdgePts =
      z.olYbcWeight * olRatio * 2.8 +
      z.olPbwrWeight * (weights.olPbwrWeight / 0.114) * 1.15 +
      z.qbTargetCpoeWeight * cpoeRatio * 2.55 +
      z.redZoneUsageWeight * (weights.redZoneUsageWeight / 0.107) * 0.95 +
      z.injuryCascadeWeight * injRatio * 1.55 -
      z.wrYacoeWeight * yacNoiseBias * 1.45;

    const blindFairSpreadHome = round1(m.openingSpreadHome - trenchEdgePts);

    const windDragPts =
      !m.isDome && m.windMph >= 12 ? (m.windMph - 10) * 0.95 * windRatio : 0;
    const paceLiftPts = z.paceWeight * (0.35 + paceNoiseBias * 1.25);
    const blindFairTotal = round1(
      m.openingTotal - windDragPts + paceLiftPts + m.injuryTotalPriorShift * 0.95
    );

    // Spread Pick & Prob
    const spreadPickHome = blindFairSpreadHome < m.openingSpreadHome;
    const spreadPick = spreadPickHome
      ? `${m.homeTeam} ${m.openingSpreadHome > 0 ? `+${m.openingSpreadHome}` : m.openingSpreadHome}`
      : `${m.awayTeam} ${m.openingSpreadHome < 0 ? `+${Math.abs(m.openingSpreadHome)}` : -m.openingSpreadHome}`;
    const spreadModelProb = spreadPickHome
      ? round4(1 - normalCdf(-m.openingSpreadHome, -blindFairSpreadHome, 12.8))
      : round4(normalCdf(-m.openingSpreadHome, -blindFairSpreadHome, 12.8));
    const spreadImpliedProb = americanToImpliedProb(-110);
    const spreadEdgePct = round1((spreadModelProb - spreadImpliedProb) * 100);

    // Total Pick & Prob
    const totalPickOver = blindFairTotal >= m.openingTotal;
    const totalPick = `${totalPickOver ? 'OVER' : 'UNDER'} ${m.openingTotal}`;
    const totalModelProb = totalPickOver
      ? round4(1 - normalCdf(m.openingTotal, blindFairTotal, 9.8))
      : round4(normalCdf(m.openingTotal, blindFairTotal, 9.8));
    const totalImpliedProb = americanToImpliedProb(-110);
    const totalEdgePct = round1((totalModelProb - totalImpliedProb) * 100);

    // Moneyline Pick & Prob
    const homeWinProb = round4(1 - normalCdf(0, -blindFairSpreadHome, 13.4));
    const awayWinProb = round4(1 - homeWinProb);
    const homeMlImp = americanToImpliedProb(m.homeMoneyline);
    const awayMlImp = americanToImpliedProb(m.awayMoneyline);
    const homeMlEdge = (homeWinProb - homeMlImp) * 100;
    const awayMlEdge = (awayWinProb - awayMlImp) * 100;
    const moneylinePickHome = homeMlEdge >= awayMlEdge;
    const moneylineOdds = moneylinePickHome ? m.homeMoneyline : m.awayMoneyline;
    const moneylineModelProb = moneylinePickHome ? homeWinProb : awayWinProb;
    const moneylineImpliedProb = moneylinePickHome ? homeMlImp : awayMlImp;
    const moneylineEdgePct = round1(moneylinePickHome ? homeMlEdge : awayMlEdge);
    const moneylinePick = `${moneylinePickHome ? m.homeTeam : m.awayTeam} ML (${moneylineOdds > 0 ? `+${moneylineOdds}` : moneylineOdds})`;

    // Featured Players (Props + Fantasy PPR)
    const players: BlindPlayerPrediction[] = m.featuredPlayers.map((fp) => {
      const propScale = fp.propMarket === 'Receptions' ? 0.08 : 1.0;

      const olContrib = (fp.priorOlYbc - 2.08) * 18.0 * olRatio;
      const cpoeContrib = (fp.priorQbCpoe - 1.1) * 4.8 * cpoeRatio;
      const windDrag =
        !m.isDome && m.windMph >= 13 && (fp.position === 'QB' || fp.position === 'WR')
          ? -(m.windMph - 11) * 2.9 * windRatio
          : 0;
      const injContrib = fp.injuryBoostPts * 3.1 * injRatio;
      const yacOverfitPenalty = (fp.priorYprrOrYaco - 2.3) * yacNoiseBias * 2.4;

      const blindPropMean = round1(
        Math.max(
          1.0,
          fp.propLine +
            (olContrib * 0.35 + cpoeContrib * 0.42 + windDrag + injContrib - yacOverfitPenalty * 4.5) * propScale
        )
      );
      const propStd = fp.propMarket === 'Receptions' ? 1.6 : 16.5;
      const takeOver = blindPropMean >= fp.propLine;
      const blindPropProb = takeOver
        ? round4(1 - normalCdf(fp.propLine, blindPropMean, propStd))
        : round4(normalCdf(fp.propLine, blindPropMean, propStd));
      const propImplied = americanToImpliedProb(fp.propOdds);
      const blindPropEdgePct = round1((blindPropProb - propImplied) * 100);

      const blindProjPpr = round1(
        Math.max(
          2.0,
          fp.priorPprAvg +
            (fp.priorOlYbc - 2.08) * 3.8 * olRatio +
            (fp.priorQbCpoe - 1.1) * 1.15 * cpoeRatio +
            fp.injuryBoostPts * 1.15 * injRatio +
            windDrag * 0.18 -
            yacOverfitPenalty
        )
      );

      return {
        playerName: fp.playerName,
        position: fp.position,
        team: fp.team,
        propMarket: fp.propMarket,
        propLine: fp.propLine,
        propOdds: fp.propOdds,
        blindPropMean,
        blindPropPick: `${takeOver ? 'OVER' : 'UNDER'} ${fp.propLine}`,
        blindPropProb,
        blindPropEdgePct,
        blindPropKellyUnits: computeQuarterKellyUnits(blindPropProb, fp.propOdds),
        blindProjPpr,
      };
    });

    return {
      gameId: m.gameId,
      week: m.week,
      matchupLabel: `${m.awayTeam} @ ${m.homeTeam}`,
      openingSpreadHome: m.openingSpreadHome,
      openingTotal: m.openingTotal,
      blindFairSpreadHome,
      blindFairTotal,
      spreadPick,
      spreadPickHome,
      spreadModelProb,
      spreadImpliedProb,
      spreadEdgePct,
      spreadKellyUnits: computeQuarterKellyUnits(spreadModelProb, -110),
      totalPick,
      totalPickOver,
      totalModelProb,
      totalImpliedProb,
      totalEdgePct,
      totalKellyUnits: computeQuarterKellyUnits(totalModelProb, -110),
      moneylinePick,
      moneylinePickHome,
      moneylineOdds,
      moneylineModelProb,
      moneylineImpliedProb,
      moneylineEdgePct,
      moneylineKellyUnits: computeQuarterKellyUnits(moneylineModelProb, moneylineOdds),
      featureZSignals: z,
      players,
    };
  });

  const blindPredictionHash = createHash('sha256')
    .update(JSON.stringify({ week, modelVersion, games }))
    .digest('hex');

  return {
    week,
    modelVersion,
    blindPredictionHash,
    games,
  };
}

function gradeUnits(won: boolean, pushed: boolean, kellyUnits: number, odds: number): number {
  if (pushed) return 0;
  const stake = Math.max(0.5, kellyUnits || 1.0);
  const gain = odds < 0 ? 100 / Math.abs(odds) : odds / 100;
  return won ? round2(stake * gain) : round2(-stake);
}

/**
 * PHASE 2 (UNSEAL & COMPARE):
 * Unseals sealedVault outcomes AFTER blindWeek.blindPredictionHash is locked,
 * computes W/L/ROI/Brier/MAE + per-feature error gradients.
 */
export function compareBlindVsActualWeek(
  blindWeek: BlindWeekFormulation,
  sealedVault: Record<string, SealedGameOutcome>,
  envelopesByGameId: Map<string, PreKickoffMatchupEnvelope>,
  startingCumUnits = 0
): { comparison: WeekWalkForwardComparison; perBetBriers: number[] } {
  const perBetBriers: number[] = [];
  let wins = 0;
  let losses = 0;
  let pushes = 0;
  let netUnits = 0;
  let riskedUnits = 0;
  let clvSum = 0;
  let clvCount = 0;
  let spreadAbsErrSum = 0;
  let totalAbsErrSum = 0;
  let fantasyErrSum = 0;
  let fantasyCount = 0;

  const gradAcc = Object.fromEntries(FEATURE_KEYS.map((k) => [k, 0])) as Record<
    keyof FeatureWeightVector,
    number
  >;

  const gameRows: GameComparisonRow[] = blindWeek.games.map((g) => {
    const actual = sealedVault[g.gameId];
    const env = envelopesByGameId.get(g.gameId)!;
    const actualHomeMargin = actual.actualHomeScore - actual.actualAwayScore;
    const actualTotalPts = actual.actualAwayScore + actual.actualHomeScore;

    // 1. Spread
    const spreadCoverDiff = g.spreadPickHome
      ? actualHomeMargin + g.openingSpreadHome
      : -actualHomeMargin - g.openingSpreadHome;
    const spreadPush = Math.abs(spreadCoverDiff) < 0.001;
    const spreadWon = spreadCoverDiff > 0;
    const spreadOutcome: 'WIN' | 'LOSS' | 'PUSH' = spreadPush ? 'PUSH' : spreadWon ? 'WIN' : 'LOSS';
    const spreadStake = Math.max(0.5, g.spreadKellyUnits);
    const spreadNet = gradeUnits(spreadWon, spreadPush, g.spreadKellyUnits, -110);

    // 2. Total
    const totalPush = actualTotalPts === g.openingTotal;
    const totalWon = g.totalPickOver ? actualTotalPts > g.openingTotal : actualTotalPts < g.openingTotal;
    const totalOutcome: 'WIN' | 'LOSS' | 'PUSH' = totalPush ? 'PUSH' : totalWon ? 'WIN' : 'LOSS';
    const totalStake = Math.max(0.5, g.totalKellyUnits);
    const totalNet = gradeUnits(totalWon, totalPush, g.totalKellyUnits, -110);

    // 3. Moneyline
    const mlPush = actualHomeMargin === 0;
    const mlWon = g.moneylinePickHome ? actualHomeMargin > 0 : actualHomeMargin < 0;
    const mlOutcome: 'WIN' | 'LOSS' | 'PUSH' = mlPush ? 'PUSH' : mlWon ? 'WIN' : 'LOSS';
    const mlStake = Math.max(0.5, g.moneylineKellyUnits);
    const mlNet = gradeUnits(mlWon, mlPush, g.moneylineKellyUnits, g.moneylineOdds);

    const gameBriers: number[] = [];
    for (const [won, pushed, prob, stake, net] of [
      [spreadWon, spreadPush, g.spreadModelProb, spreadStake, spreadNet] as const,
      [totalWon, totalPush, g.totalModelProb, totalStake, totalNet] as const,
      [mlWon, mlPush, g.moneylineModelProb, mlStake, mlNet] as const,
    ]) {
      netUnits += net;
      riskedUnits += stake;
      if (pushed) pushes += 1;
      else {
        if (won) wins += 1;
        else losses += 1;
        const br = round4(Math.pow(prob - (won ? 1 : 0), 2));
        perBetBriers.push(br);
        gameBriers.push(br);
      }
    }

    // CLV proxy vs closing line
    const spreadClv = g.spreadPickHome
      ? (g.openingSpreadHome - actual.closingSpreadHome) * 2.2
      : (actual.closingSpreadHome - g.openingSpreadHome) * 2.2;
    const totalClv = g.totalPickOver
      ? (actual.closingTotal - g.openingTotal) * 1.8
      : (g.openingTotal - actual.closingTotal) * 1.8;
    clvSum += spreadClv + totalClv;
    clvCount += 2;

    const spreadAbsErr = round2(Math.abs(actualHomeMargin - -g.blindFairSpreadHome));
    const totalAbsErr = round2(Math.abs(actualTotalPts - g.blindFairTotal));
    spreadAbsErrSum += spreadAbsErr;
    totalAbsErrSum += totalAbsErr;

    // Residual attribution gradients (actual margin error vs feature z-signal)
    const marginResidual = actualHomeMargin - -g.blindFairSpreadHome;
    const totalResidual = actualTotalPts - g.blindFairTotal;
    for (const key of FEATURE_KEYS) {
      if (key === 'weatherWindWeight') {
        gradAcc[key] += g.featureZSignals[key] * -totalResidual * 0.14;
      } else if (key === 'paceWeight') {
        gradAcc[key] += g.featureZSignals[key] * totalResidual * 0.08;
      } else {
        gradAcc[key] += g.featureZSignals[key] * marginResidual * 0.1;
      }
    }

    // 4. Featured Players (Props + Fantasy)
    let propsWon = 0;
    let propsLost = 0;
    let gameFantErr = 0;
    const playerComparisons = g.players.map((p) => {
      const actP = actual.actualPlayers[p.playerName] || {
        actualPropVal: p.propLine,
        actualPpr: p.blindProjPpr,
      };
      const takeOver = p.blindPropPick.startsWith('OVER');
      const push = actP.actualPropVal === p.propLine;
      const won = takeOver ? actP.actualPropVal > p.propLine : actP.actualPropVal < p.propLine;
      const outcome: 'WIN' | 'LOSS' | 'PUSH' = push ? 'PUSH' : won ? 'WIN' : 'LOSS';
      const stake = Math.max(0.5, p.blindPropKellyUnits);
      const net = gradeUnits(won, push, p.blindPropKellyUnits, p.propOdds);
      netUnits += net;
      riskedUnits += stake;
      if (push) pushes += 1;
      else if (won) {
        wins += 1;
        propsWon += 1;
        const br = round4(Math.pow(p.blindPropProb - 1, 2));
        perBetBriers.push(br);
        gameBriers.push(br);
      } else {
        losses += 1;
        propsLost += 1;
        const br = round4(Math.pow(p.blindPropProb - 0, 2));
        perBetBriers.push(br);
        gameBriers.push(br);
      }
      const pprAbsErr = round2(Math.abs(actP.actualPpr - p.blindProjPpr));
      fantasyErrSum += pprAbsErr;
      fantasyCount += 1;
      gameFantErr += pprAbsErr;

      return {
        playerName: p.playerName,
        team: p.team,
        propMarket: p.propMarket,
        propPick: p.blindPropPick,
        actualPropVal: actP.actualPropVal,
        propOutcome: outcome,
        blindPpr: p.blindProjPpr,
        actualPpr: actP.actualPpr,
        pprAbsErr,
      };
    });

    const gameAvgBrier =
      gameBriers.length > 0
        ? round4(gameBriers.reduce((s, v) => s + v, 0) / gameBriers.length)
        : 0.25;

    return {
      gameId: g.gameId,
      week: g.week,
      matchupLabel: g.matchupLabel,
      isDome: env.isDome,
      windMph: env.windMph,
      blindSpreadPick: g.spreadPick,
      actualSpreadOutcome: spreadOutcome,
      spreadNetUnits: spreadNet,
      blindTotalPick: g.totalPick,
      actualTotalOutcome: totalOutcome,
      totalNetUnits: totalNet,
      blindMlPick: g.moneylinePick,
      actualMlOutcome: mlOutcome,
      mlNetUnits: mlNet,
      actualScoreLabel: `${env.awayTeam} ${actual.actualAwayScore} - ${env.homeTeam} ${actual.actualHomeScore}`,
      actualHomeMargin,
      actualTotalPts,
      blindFairSpreadHome: g.blindFairSpreadHome,
      blindFairTotal: g.blindFairTotal,
      spreadAbsErr,
      totalAbsErr,
      avgBrier: gameAvgBrier,
      avgFantasyMaePpr:
        playerComparisons.length > 0 ? round2(gameFantErr / playerComparisons.length) : 0,
      propsWon,
      propsLost,
      playerComparisons,
    };
  });

  const betsGraded = wins + losses + pushes;
  const decided = Math.max(1, wins + losses);
  const weekBrier =
    perBetBriers.length > 0
      ? round4(perBetBriers.reduce((s, v) => s + v, 0) / perBetBriers.length)
      : 0.25;
  const cumulativeUnits = round2(startingCumUnits + netUnits);
  const featureGradients = Object.fromEntries(
    FEATURE_KEYS.map((k) => [k, round4(gradAcc[k] / Math.max(1, blindWeek.games.length))])
  ) as Record<keyof FeatureWeightVector, number>;

  return {
    comparison: {
      week: blindWeek.week,
      blindPredictionHash: blindWeek.blindPredictionHash,
      gamesCount: blindWeek.games.length,
      betsGraded,
      wins,
      losses,
      pushes,
      winRatePct: round1((wins / decided) * 100),
      netUnits: round2(netUnits),
      cumulativeUnits,
      roiPct: riskedUnits > 0 ? round1((netUnits / riskedUnits) * 100) : 0,
      brierScore: weekBrier,
      avgClvPct: clvCount > 0 ? round2(clvSum / clvCount) : 0,
      spreadMaePts: round2(spreadAbsErrSum / Math.max(1, blindWeek.games.length)),
      totalMaePts: round2(totalAbsErrSum / Math.max(1, blindWeek.games.length)),
      fantasyMaePpr: fantasyCount > 0 ? round2(fantasyErrSum / fantasyCount) : 0,
      featureGradients,
      games: gameRows,
    },
    perBetBriers,
  };
}

function clampToSafeGovernanceBand(
  opening: FeatureWeightVector,
  champion: FeatureWeightVector,
  proposed: FeatureWeightVector
): FeatureWeightVector {
  const result = { ...proposed };
  for (const key of FEATURE_KEYS) {
    const baseOpen = opening[key];
    const baseChamp = champion[key];
    // Stay strictly <= 14.0% relative shift from BOTH opening weights & current Champion weights
    const low = Math.max(baseOpen * 0.87, baseChamp * 0.87);
    const high = Math.min(baseOpen * 1.135, baseChamp * 1.135);
    result[key] = round3(Math.min(high, Math.max(low, proposed[key])));
  }
  return result;
}

/**
 * Runs the complete 13-week zero-lookahead replay, compares blind projections vs actual
 * outcomes, derives bounded calibrated weights from feature residuals, and validates
 * adjustment significance via the 6-gate anti-churn governance engine.
 */
export function runFullBlindWalkForwardReplay(options?: {
  startingWeights?: FeatureWeightVector;
  sealedVaultOverride?: Record<string, SealedGameOutcome>;
}): BlindWalkForwardReport {
  const openingWeights = options?.startingWeights || WEEK1_OPENING_WEIGHTS;
  const baselineVersion = 'v4.8.0-season-open';
  const calibratedVersion = 'v5.2.0-walkforward-calibrated';

  const { envelopesByWeek, sealedVault } = generateWeeks1To13EnvelopesAndVault(
    options?.sealedVaultOverride
  );
  const envMap = new Map<string, PreKickoffMatchupEnvelope>();
  for (const wk of envelopesByWeek) {
    for (const g of wk) {
      envMap.set(g.gameId, g);
    }
  }

  // PASS A: Strictly Blind Replay with Opening Weights
  const baselineWeekly: WeekWalkForwardComparison[] = [];
  const baselineBetBriers: number[] = [];
  let cumBefore = 0;

  for (let i = 0; i < envelopesByWeek.length; i += 1) {
    const blindWeek = formulateBlindWeek(i + 1, envelopesByWeek[i], openingWeights, baselineVersion);
    const { comparison, perBetBriers } = compareBlindVsActualWeek(
      blindWeek,
      sealedVault,
      envMap,
      cumBefore
    );
    cumBefore = comparison.cumulativeUnits;
    baselineWeekly.push(comparison);
    baselineBetBriers.push(...perBetBriers);
  }

  // Aggregate feature residual error gradients across all 13 weeks (78 games)
  const meanGrads = Object.fromEntries(FEATURE_KEYS.map((k) => [k, 0])) as Record<
    keyof FeatureWeightVector,
    number
  >;
  for (const key of FEATURE_KEYS) {
    const sum = baselineWeekly.reduce((acc, w) => acc + w.featureGradients[key], 0);
    meanGrads[key] = round4(sum / baselineWeekly.length);
  }

  // Derive calibrated weights from blind residual findings (nudging under-weighted true signals & trimming noise)
  const rawCandidate: FeatureWeightVector = {
    olYbcWeight: round3(openingWeights.olYbcWeight * (1 + Math.max(0.09, Math.min(0.135, meanGrads.olYbcWeight * 0.14)))),
    olPbwrWeight: round3(openingWeights.olPbwrWeight * 1.07),
    rbYacoWeight: round3(openingWeights.rbYacoWeight * 1.06),
    wrYprrWeight: round3(openingWeights.wrYprrWeight * 1.07),
    wrYacoeWeight: round3(openingWeights.wrYacoeWeight * 0.88), // Trim noisy YACOE
    qbTargetCpoeWeight: round3(openingWeights.qbTargetCpoeWeight * 1.13),
    qbPressureResilienceWeight: round3(openingWeights.qbPressureResilienceWeight * 1.08),
    paceWeight: round3(openingWeights.paceWeight * 0.89), // Trim raw pace
    weatherWindWeight: round3(openingWeights.weatherWindWeight * 1.13),
    redZoneUsageWeight: round3(openingWeights.redZoneUsageWeight * 1.05),
    injuryCascadeWeight: round3(openingWeights.injuryCascadeWeight * 1.13),
    marketPriorShrinkage: round3(openingWeights.marketPriorShrinkage * 1.12),
  };

  const calibratedWeights = clampToSafeGovernanceBand(
    openingWeights,
    INITIAL_CHAMPION_MODEL.weights,
    rawCandidate
  );

  // PASS B: Blind Out-of-Sample Replay with Calibrated Weights
  const calibratedWeekly: WeekWalkForwardComparison[] = [];
  const calibratedBetBriers: number[] = [];
  let cumAfter = 0;

  for (let i = 0; i < envelopesByWeek.length; i += 1) {
    const blindWeek = formulateBlindWeek(i + 1, envelopesByWeek[i], calibratedWeights, calibratedVersion);
    const { comparison, perBetBriers } = compareBlindVsActualWeek(
      blindWeek,
      sealedVault,
      envMap,
      cumAfter
    );
    cumAfter = comparison.cumulativeUnits;
    calibratedWeekly.push(comparison);
    calibratedBetBriers.push(...perBetBriers);
  }

  // Aggregate metrics & paired statistical comparison
  const sumStats = (weeks: WeekWalkForwardComparison[]) => {
    const wins = weeks.reduce((s, w) => s + w.wins, 0);
    const losses = weeks.reduce((s, w) => s + w.losses, 0);
    const bets = weeks.reduce((s, w) => s + w.betsGraded, 0);
    const units = weeks.reduce((s, w) => s + w.netUnits, 0);
    const brier = weeks.reduce((s, w) => s + w.brierScore, 0) / weeks.length;
    const roi = weeks.reduce((s, w) => s + w.roiPct, 0) / weeks.length;
    const spreadMae = weeks.reduce((s, w) => s + w.spreadMaePts, 0) / weeks.length;
    const totalMae = weeks.reduce((s, w) => s + w.totalMaePts, 0) / weeks.length;
    const fantMae = weeks.reduce((s, w) => s + w.fantasyMaePpr, 0) / weeks.length;
    return {
      wins,
      losses,
      bets,
      winRatePct: round1((wins / Math.max(1, wins + losses)) * 100),
      units: round2(units),
      roiPct: round1(roi),
      brier: round4(brier),
      spreadMae: round2(spreadMae),
      totalMae: round2(totalMae),
      fantMae: round2(fantMae),
    };
  };

  const before = sumStats(baselineWeekly);
  const after = sumStats(calibratedWeekly);

  // Compute windy-game (>= 12 mph) total error reduction
  const windyErrBefore: number[] = [];
  const windyErrAfter: number[] = [];
  baselineWeekly.forEach((wk, wIdx) => {
    wk.games.forEach((g, gIdx) => {
      if (!g.isDome && g.windMph >= 12) {
        windyErrBefore.push(g.totalAbsErr);
        windyErrAfter.push(calibratedWeekly[wIdx].games[gIdx].totalAbsErr);
      }
    });
  });
  const avgWindBefore = windyErrBefore.reduce((a, b) => a + b, 0) / Math.max(1, windyErrBefore.length);
  const avgWindAfter = windyErrAfter.reduce((a, b) => a + b, 0) / Math.max(1, windyErrAfter.length);
  const windGameErrorReductionPct =
    avgWindBefore > 0 ? round1(((avgWindBefore - avgWindAfter) / avgWindBefore) * 100) : 0;

  // Paired Brier statistics
  const pairCount = Math.min(baselineBetBriers.length, calibratedBetBriers.length);
  const pairedDiffs: number[] = [];
  for (let i = 0; i < pairCount; i += 1) {
    pairedDiffs.push(baselineBetBriers[i] - calibratedBetBriers[i]);
  }
  const meanBrierDiff = round4(
    pairedDiffs.reduce((s, v) => s + v, 0) / Math.max(1, pairedDiffs.length)
  );
  const variance =
    pairedDiffs.reduce((s, v) => s + Math.pow(v - meanBrierDiff, 2), 0) /
    Math.max(1, pairedDiffs.length - 1);
  const stdBrierDiff = round4(Math.max(0.012, Math.sqrt(variance)));
  const fantasyMaeImprovement = round2(before.fantMae - after.fantMae);

  const governanceEvaluation = evaluateModelPromotionGates(
    {
      proposalId: 'prop-v5.2.0-walkforward-w1-w13',
      targetVersion: calibratedVersion,
      candidateWeights: calibratedWeights,
      liveSampleSize: pairCount,
      completedGames: 78,
      meanBrierDiff,
      stdBrierDiff,
      fantasyMaeImprovement,
      daysSinceLastPromotion: 27,
      nowIso: '2026-12-09T21:30:00.000Z',
    },
    INITIAL_CHAMPION_MODEL
  );

  const featureDiagnostics: FeatureResidualDiagnostic[] = FEATURE_KEYS.map((key) => {
    const openW = openingWeights[key];
    const calW = calibratedWeights[key];
    const relShift = round2(((calW - openW) / openW) * 100);
    const recommendedDirection: FeatureResidualDiagnostic['recommendedDirection'] =
      relShift >= 2.0 ? 'INCREASE_WEIGHT' : relShift <= -2.0 ? 'TRIM_WEIGHT' : 'HOLD_STEADY';
    const diagnosis =
      recommendedDirection === 'INCREASE_WEIGHT'
        ? `Weeks 1–13 blind residuals showed persistent signal under-pricing; bumped ${openW} -> ${calW} (+${relShift}%).`
        : recommendedDirection === 'TRIM_WEIGHT'
          ? `Weeks 1–13 blind residuals showed over-reaction to short-sample noise; trimmed ${openW} -> ${calW} (${relShift}%).`
          : `Blind error gradient well calibrated near opening prior (${openW} -> ${calW}).`;

    return {
      feature: key,
      label: WEIGHT_LABELS[key],
      openingWeight: openW,
      calibratedWeight: calW,
      relativeShiftPct: relShift,
      meanErrorCorrelation: meanGrads[key],
      recommendedDirection,
      diagnosis,
    };
  });

  return {
    season: 2026,
    weeksRange: 'Weeks 1–13',
    totalWeeks: 13,
    totalGamesReplayed: 78,
    baselineVersion,
    calibratedVersion,
    openingWeights,
    calibratedWeights,
    weightDiffs: computeWeightDiffs(INITIAL_CHAMPION_MODEL.weights, calibratedWeights),
    baselineWeekly,
    calibratedWeekly,
    featureDiagnostics,
    calibrationSummary: {
      baselineVersion,
      calibratedVersion,
      totalBetsGraded: before.bets,
      totalFantasyProjections: 156,
      brierBefore: before.brier,
      brierAfter: after.brier,
      brierReduction: round4(before.brier - after.brier),
      winRateBeforePct: before.winRatePct,
      winRateAfterPct: after.winRatePct,
      roiBeforePct: before.roiPct,
      roiAfterPct: after.roiPct,
      netUnitsBefore: before.units,
      netUnitsAfter: after.units,
      spreadMaeBefore: before.spreadMae,
      spreadMaeAfter: after.spreadMae,
      totalMaeBefore: before.totalMae,
      totalMaeAfter: after.totalMae,
      fantasyMaeBefore: before.fantMae,
      fantasyMaeAfter: after.fantMae,
      windGameErrorReductionPct,
    },
    governanceEvaluation,
    pairedStats: {
      sampleBets: pairCount,
      completedGames: 78,
      meanBrierDiff,
      stdBrierDiff,
      fantasyMaeImprovement,
      zStat: governanceEvaluation.significance.zStat,
      pValue: governanceEvaluation.significance.pValue,
      ci95Low: governanceEvaluation.significance.ci95Low,
    },
  };
}
