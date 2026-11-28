import { NextResponse } from 'next/server';

export interface SimulatedContestLineup {
  id: string;
  lineupIndex: number;
  primaryStack: string;
  projectedPoints: number;
  cumulativeOwnershipPct: number;
  simulatedRoiPct: number; // e.g. +34.2%
  cashRatePct: number; // Top 20%
  topOnePercentFinishPct: number; // Top 1%
  firstPlaceEquityUsd: number; // e.g. $14,250 on $20 entry
  duplicationRiskPct: number; // e.g. 0.002%
  rosterOverview: string;
}

const CONTEST_LINEUPS: SimulatedContestLineup[] = [
  {
    id: 'sim-lineup-1',
    lineupIndex: 1,
    primaryStack: 'Sam Darnold + AJ Barner (SEA) + Trey McBride (ARI Bring-Back)',
    projectedPoints: 148.4,
    cumulativeOwnershipPct: 68.5,
    simulatedRoiPct: +42.8,
    cashRatePct: 24.5,
    topOnePercentFinishPct: 3.8,
    firstPlaceEquityUsd: 18400,
    duplicationRiskPct: 0.001,
    rosterOverview: 'Darnold, Walker III, Gibbs, Pickens, St. Brown, Wilson, Barner, McBride, Browns DST'
  },
  {
    id: 'sim-lineup-2',
    lineupIndex: 2,
    primaryStack: 'Dak Prescott + George Pickens (DAL) + Saquon Barkley (PHI Bring-Back)',
    projectedPoints: 152.1,
    cumulativeOwnershipPct: 82.0,
    simulatedRoiPct: +38.5,
    cashRatePct: 28.2,
    topOnePercentFinishPct: 4.1,
    firstPlaceEquityUsd: 21500,
    duplicationRiskPct: 0.004,
    rosterOverview: 'Prescott, Barkley, Hall, Pickens, Lamb, Horton, Barner, Ferguson, Eagles DST'
  },
  {
    id: 'sim-lineup-3',
    lineupIndex: 3,
    primaryStack: 'Jared Goff + Amon-Ra St. Brown (DET) + Nico Collins (HOU Bring-Back)',
    projectedPoints: 149.8,
    cumulativeOwnershipPct: 91.2,
    simulatedRoiPct: +24.0,
    cashRatePct: 31.0,
    topOnePercentFinishPct: 2.9,
    firstPlaceEquityUsd: 11200,
    duplicationRiskPct: 0.015,
    rosterOverview: 'Goff, Gibbs, Mixon, St. Brown, Collins, Dell, LaPorta, Williams, Lions DST'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    engine: '100,000-Lineup GPP Tournament Field Simulation Solver v4.8',
    targetContest: 'DraftKings $3.5M Fantasy Football World Championship ($20 Entry, 100k Field)',
    fieldSimulationsSampled: 100000,
    portfolioExpectedValueRoi: +35.1,
    simulatedLineups: CONTEST_LINEUPS,
    timestamp: new Date().toISOString()
  });
}
