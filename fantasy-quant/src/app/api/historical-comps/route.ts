import { NextResponse } from 'next/server';

export interface HistoricalCompMatch {
  historicalPlayer: string;
  season: number;
  week: number;
  opponent: string;
  oppCoordinator: string;
  similarityScorePct: number; // e.g. 96.4%
  actualPprPoints: number;
  statLine: string; // e.g. "8 rec, 114 yds, 1 TD"
  sharedTacticalTrait: string;
}

export interface PlayerHistoricalCompRecord {
  id: string;
  name: string;
  position: 'WR' | 'RB' | 'TE';
  team: string;
  opponent: string;
  oppDefensiveCoordinator: string;
  coverageArchetype: string;
  physicalProfile: {
    height: string;
    weightLbs: number;
    fortyYardDashSec: number;
    targetShare: number;
    adot: number;
    slotRate: number;
  };
  empiricalDistribution: {
    p10Floor: number;
    p50Median: number;
    p80Ceiling: number;
    p95Boom: number;
  };
  topHistoricalComps: HistoricalCompMatch[];
  tacticalSchemeVulnerability: string;
}

export interface HistoricalCompsResponse {
  slateWeek: number;
  activePlayers: PlayerHistoricalCompRecord[];
}

export async function GET() {
  const data: HistoricalCompsResponse = {
    slateWeek: 10,
    activePlayers: [
      {
        id: 'wr-lamb',
        name: 'CeeDee Lamb',
        position: 'WR',
        team: 'DAL',
        opponent: 'PHI',
        oppDefensiveCoordinator: 'Vic Fangio',
        coverageArchetype: 'Two-High Split Safety (Cover 6 / Cover 4 Quarters)',
        physicalProfile: {
          height: "6'2\"",
          weightLbs: 200,
          fortyYardDashSec: 4.50,
          targetShare: 31.0,
          adot: 9.4,
          slotRate: 58.2,
        },
        empiricalDistribution: {
          p10Floor: 9.2,
          p50Median: 17.8,
          p80Ceiling: 24.5,
          p95Boom: 32.4,
        },
        topHistoricalComps: [
          {
            historicalPlayer: 'Cooper Kupp',
            season: 2021,
            week: 8,
            opponent: 'DEN (Fangio)',
            oppCoordinator: 'Vic Fangio',
            similarityScorePct: 97.2,
            actualPprPoints: 26.5,
            statLine: '9 rec, 115 yds, 1 TD',
            sharedTacticalTrait: 'Exploited intermediate void between quarters safeties and hook-curling linebackers on crossers.',
          },
          {
            historicalPlayer: 'Amon-Ra St. Brown',
            season: 2023,
            week: 11,
            opponent: 'MIA (Fangio)',
            oppCoordinator: 'Vic Fangio',
            similarityScorePct: 94.8,
            actualPprPoints: 23.6,
            statLine: '8 rec, 96 yds, 1 TD',
            sharedTacticalTrait: 'High-volume slot options commanded 30%+ target share underneath deep coverage umbrellas.',
          },
          {
            historicalPlayer: 'Keenan Allen',
            season: 2020,
            week: 16,
            opponent: 'DEN (Fangio)',
            oppCoordinator: 'Vic Fangio',
            similarityScorePct: 93.5,
            actualPprPoints: 19.8,
            statLine: '9 rec, 67 yds, 1 TD',
            sharedTacticalTrait: 'Precision pivot and whip routes neutralized Fangio pass-rush contain.',
          },
        ],
        tacticalSchemeVulnerability: 'Vic Fangio defenses restrict 30+ yard boundary explosives but bleed heavy reception volume to high-efficiency slot anchors.',
      },
      {
        id: 'wr-jefferson',
        name: 'Justin Jefferson',
        position: 'WR',
        team: 'MIN',
        opponent: 'JAX',
        oppDefensiveCoordinator: 'Ryan Nielsen',
        coverageArchetype: 'Single-High Press-Man Heavy (Cover 1 / Cover 3 Match)',
        physicalProfile: {
          height: "6'1\"",
          weightLbs: 195,
          fortyYardDashSec: 4.43,
          targetShare: 32.5,
          adot: 12.8,
          slotRate: 34.0,
        },
        empiricalDistribution: {
          p10Floor: 12.4,
          p50Median: 22.0,
          p80Ceiling: 29.5,
          p95Boom: 38.6,
        },
        topHistoricalComps: [
          {
            historicalPlayer: "Ja'Marr Chase",
            season: 2023,
            week: 13,
            opponent: 'JAX',
            oppCoordinator: 'Ryan Nielsen',
            similarityScorePct: 96.8,
            actualPprPoints: 31.9,
            statLine: '11 rec, 149 yds, 1 TD',
            sharedTacticalTrait: 'Press-man single boundary coverage destroyed on stutter-go and dig combinations.',
          },
          {
            historicalPlayer: 'Davante Adams',
            season: 2022,
            week: 9,
            opponent: 'JAX',
            oppCoordinator: 'Patrick Graham',
            similarityScorePct: 94.2,
            actualPprPoints: 36.6,
            statLine: '10 rec, 146 yds, 2 TD',
            sharedTacticalTrait: 'Isolated perimeter release wins yielding immediate separation on far hash boundary.',
          },
        ],
        tacticalSchemeVulnerability: 'Ryan Nielsen press-man coverage lacks safety bracket depth, leaving elite separators in isolated 1-on-1 matchups.',
      },
      {
        id: 'rb-barkley',
        name: 'Saquon Barkley',
        position: 'RB',
        team: 'PHI',
        opponent: 'DAL',
        oppDefensiveCoordinator: 'Mike Zimmer',
        coverageArchetype: 'Light-Box Gapped Front (Cover 2 / Nickel Base)',
        physicalProfile: {
          height: "6'0\"",
          weightLbs: 233,
          fortyYardDashSec: 4.40,
          targetShare: 14.5,
          adot: 1.2,
          slotRate: 8.0,
        },
        empiricalDistribution: {
          p10Floor: 14.8,
          p50Median: 23.4,
          p80Ceiling: 31.0,
          p95Boom: 42.0,
        },
        topHistoricalComps: [
          {
            historicalPlayer: 'Derrick Henry',
            season: 2024,
            week: 3,
            opponent: 'DAL (Zimmer)',
            oppCoordinator: 'Mike Zimmer',
            similarityScorePct: 98.4,
            actualPprPoints: 33.1,
            statLine: '25 car, 151 yds, 2 TD',
            sharedTacticalTrait: 'Destroyed Zimmer undersized defensive interior with gap-scheme downhill power running.',
          },
          {
            historicalPlayer: 'Alvin Kamara',
            season: 2024,
            week: 2,
            opponent: 'DAL (Zimmer)',
            oppCoordinator: 'Mike Zimmer',
            similarityScorePct: 95.0,
            actualPprPoints: 44.0,
            statLine: '20 car, 115 yds, 3 TD | 2 rec, 65 yds, 1 TD',
            sharedTacticalTrait: 'Misdirection outside zone sweeps out-leveraged Dallas undisciplined edge pursue angles.',
          },
        ],
        tacticalSchemeVulnerability: 'Mike Zimmer run defense ranks dead last in EPA per rush against heavy gap-scheme and power lead runs.',
      },
    ],
  };

  return NextResponse.json(data);
}
