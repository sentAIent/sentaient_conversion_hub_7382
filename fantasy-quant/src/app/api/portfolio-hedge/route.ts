import { NextResponse } from 'next/server';

export interface PortfolioPlayerExposure {
  playerName: string;
  position: string;
  team: string;
  seasonLongExposurePct: number; // e.g. 75% of leagues
  leaguesCount: string; // e.g. "6 of 8 leagues"
  draftKingsExposurePct: number; // e.g. 42% of DK lineups
  fanDuelExposurePct: number; // e.g. 38% of FD lineups
  fieldProjectedOwnershipPct: number; // e.g. 18.5%
  leverageDeltaPct: number; // +23.5%
  systemicRiskFactor: 'HIGH RISK' | 'HEALTHY DIVERSIFIED' | 'STRATEGIC OVERWEIGHT';
  financialExposureUsd: number; // Total stakes tied to this player
}

export interface CrossPlatformConflict {
  id: string;
  conflictType: 'SEASON-LONG VS SEASON-LONG' | 'SEASON-LONG VS DRAFTKINGS / FANDUEL';
  playerInConflict: string;
  scenarioDescription: string;
  netFinancialSwing: string;
  optimalHedgeAction: string;
}

const EXPOSURE_DATA: PortfolioPlayerExposure[] = [
  {
    playerName: 'Saquon Barkley',
    position: 'RB',
    team: 'PHI',
    seasonLongExposurePct: 75.0,
    leaguesCount: '6 of 8 Leagues',
    draftKingsExposurePct: 45.0,
    fanDuelExposurePct: 40.0,
    fieldProjectedOwnershipPct: 19.5,
    leverageDeltaPct: +25.5,
    systemicRiskFactor: 'STRATEGIC OVERWEIGHT',
    financialExposureUsd: 1450
  },
  {
    playerName: 'DK Metcalf',
    position: 'WR',
    team: 'PIT',
    seasonLongExposurePct: 62.5,
    leaguesCount: '5 of 8 Leagues',
    draftKingsExposurePct: 22.0,
    fanDuelExposurePct: 20.0,
    fieldProjectedOwnershipPct: 12.0,
    leverageDeltaPct: +10.0,
    systemicRiskFactor: 'HIGH RISK',
    financialExposureUsd: 920
  },
  {
    playerName: 'AJ Barner',
    position: 'TE',
    team: 'SEA',
    seasonLongExposurePct: 37.5,
    leaguesCount: '3 of 8 Leagues',
    draftKingsExposurePct: 35.0,
    fanDuelExposurePct: 30.0,
    fieldProjectedOwnershipPct: 7.5,
    leverageDeltaPct: +27.5,
    systemicRiskFactor: 'STRATEGIC OVERWEIGHT',
    financialExposureUsd: 480
  }
];

const CONFLICT_DATA: CrossPlatformConflict[] = [
  {
    id: 'conf-1',
    conflictType: 'SEASON-LONG VS DRAFTKINGS / FANDUEL',
    playerInConflict: 'Patrick Mahomes',
    scenarioDescription: 'Facing Mahomes in high-stakes $500 season-long league, but hold 38% Mahomes stacking exposure in DraftKings $20M Milly Maker.',
    netFinancialSwing: '+$1,200 DFS upside outweighs -$350 season-long playoff penalty on 3+ TD game.',
    optimalHedgeAction: 'Natural Financial Hedge Active: Do not alter lineups. A Mahomes explosion protects your overall portfolio equity across platforms.'
  },
  {
    id: 'conf-2',
    conflictType: 'SEASON-LONG VS SEASON-LONG',
    playerInConflict: 'Kenneth Walker III',
    scenarioDescription: 'Starting Walker in League 1 (Seed #2, $250 buy-in) while playing against him in League 4 ($50 buy-in).',
    netFinancialSwing: '+$14.20 Net Portfolio EV per Walker Touchdown.',
    optimalHedgeAction: 'Positive net equity. Root unapologetically for Walker volume.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    platformsSyncStatus: {
      seasonLong: '8 Synced Leagues (Sleeper, ESPN, Yahoo)',
      dfsDraftKings: '24 Active Lineups (Main Slate GPP + Cash)',
      dfsFanDuel: '18 Active Lineups (Sunday Million GPP)'
    },
    totalPortfolioCapitalAtRiskUsd: 3850,
    portfolioSharpeRatio: 2.14,
    exposures: EXPOSURE_DATA,
    conflicts: CONFLICT_DATA
  });
}
