import { NextResponse } from 'next/server';

export interface MMELineup {
  id: string;
  lineupIndex: number;
  platform: 'DraftKings' | 'FanDuel';
  salaryUsed: number;
  projectedFantasyPoints: number;
  cumulativeOwnershipPct: number;
  uniquenessScore: number; // 0 - 100 (95+ = ultra-contrarian solo winner profile)
  duplicationProbabilityPct: number; // e.g. 0.008% (virtually impossible to chop)
  primaryStack: string; // e.g. "Jared Goff + Amon-Ra St. Brown + Nico Collins (Bring-Back)"
  roster: {
    slot: string;
    player: string;
    team: string;
    salary: number;
    projectedOwnershipPct: number;
  }[];
}

const SAMPLE_MME_LINEUPS: MMELineup[] = [
  {
    id: 'mme-1',
    lineupIndex: 1,
    platform: 'DraftKings',
    salaryUsed: 49800,
    projectedFantasyPoints: 148.6,
    cumulativeOwnershipPct: 88.4,
    uniquenessScore: 94,
    duplicationProbabilityPct: 0.004,
    primaryStack: 'Jared Goff + Amon-Ra St. Brown + Nico Collins (Bring-Back)',
    roster: [
      { slot: 'QB', player: 'Jared Goff', team: 'DET', salary: 6400, projectedOwnershipPct: 11.2 },
      { slot: 'RB', player: 'Saquon Barkley', team: 'PHI', salary: 8400, projectedOwnershipPct: 22.0 },
      { slot: 'RB', player: 'Kenneth Walker III', team: 'SEA', salary: 6800, projectedOwnershipPct: 14.5 },
      { slot: 'WR', player: 'Amon-Ra St. Brown', team: 'DET', salary: 8200, projectedOwnershipPct: 16.0 },
      { slot: 'WR', player: 'Nico Collins', team: 'HOU', salary: 7600, projectedOwnershipPct: 15.8 },
      { slot: 'WR', player: 'Roman Wilson', team: 'PIT', salary: 3800, projectedOwnershipPct: 3.4 },
      { slot: 'TE', player: 'AJ Barner', team: 'SEA', salary: 3200, projectedOwnershipPct: 4.1 },
      { slot: 'FLEX', player: 'Tory Horton', team: 'CAR', salary: 3400, projectedOwnershipPct: 2.8 },
      { slot: 'DST', player: 'Cleveland Browns', team: 'CLE', salary: 3000, projectedOwnershipPct: 8.5 }
    ]
  },
  {
    id: 'mme-2',
    lineupIndex: 2,
    platform: 'DraftKings',
    salaryUsed: 49900,
    projectedFantasyPoints: 144.2,
    cumulativeOwnershipPct: 76.2,
    uniquenessScore: 98,
    duplicationProbabilityPct: 0.001,
    primaryStack: 'Sam Darnold + AJ Barner + Trey McBride (Bring-Back)',
    roster: [
      { slot: 'QB', player: 'Sam Darnold', team: 'SEA', salary: 5600, projectedOwnershipPct: 6.2 },
      { slot: 'RB', player: 'Jahmyr Gibbs', team: 'DET', salary: 7400, projectedOwnershipPct: 18.2 },
      { slot: 'RB', player: 'Breece Hall', team: 'NYJ', salary: 7800, projectedOwnershipPct: 12.0 },
      { slot: 'WR', player: 'George Pickens', team: 'DAL', salary: 6900, projectedOwnershipPct: 14.1 },
      { slot: 'WR', player: 'Tank Dell', team: 'HOU', salary: 6100, projectedOwnershipPct: 9.8 },
      { slot: 'WR', player: 'Jordan Watkins', team: 'SF', salary: 3500, projectedOwnershipPct: 2.1 },
      { slot: 'TE', player: 'AJ Barner', team: 'SEA', salary: 3200, projectedOwnershipPct: 4.1 },
      { slot: 'FLEX', player: 'Trey McBride', team: 'ARI', salary: 5800, projectedOwnershipPct: 11.0 },
      { slot: 'DST', player: 'Pittsburgh Steelers', team: 'PIT', salary: 3600, projectedOwnershipPct: 8.7 }
    ]
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'High-Stakes MME Portfolio & Uniqueness Optimizer v4.2',
    targetPlatforms: ['DraftKings (Classic)', 'FanDuel (Full Roster)'],
    maxLineupsAllowed: 150,
    generatedSampleCount: SAMPLE_MME_LINEUPS.length,
    lineups: SAMPLE_MME_LINEUPS
  });
}
