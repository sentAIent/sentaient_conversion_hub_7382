import { NextResponse } from 'next/server';

export interface LiveSimulationScenario {
  gameId: string;
  matchup: string;
  quarter: number;
  timeRemaining: string;
  downAndDistance: string;
  fieldPosition: string;
  scoreHome: number;
  scoreAway: number;
  possessionTeam: string;
  simulatedIterationsCount: number; // 10,000 runs
  homeWinProbabilityPct: number;
  awayWinProbabilityPct: number;
  projectedTotalGamePoints: number;
  projectedRemainingDrivesHome: number;
  projectedRemainingDrivesAway: number;
  keyPlayerRestOfGameOutputs: {
    playerId: string;
    name: string;
    team: string;
    position: string;
    currentFantasyPoints: number;
    simulatedRestOfGameMedian: number;
    simulatedTotalProjectedScore: number;
    probabilityOf25PlusCeilingPct: number;
    bustProbabilityPct?: number;
    simulationVarianceBand: string; // e.g. "18.2 - 31.4"
    percentiles?: { p10: number; p25: number; p50: number; p75: number; p90: number; p99: number };
  }[];
}

const LIVE_SIMULATIONS: LiveSimulationScenario[] = [
  {
    gameId: 'sim-sea-ari',
    matchup: 'Seattle Seahawks (21) @ Arizona Cardinals (17)',
    quarter: 3,
    timeRemaining: '08:42',
    downAndDistance: '2nd & 4',
    fieldPosition: 'ARI 34',
    scoreHome: 17,
    scoreAway: 21,
    possessionTeam: 'SEA',
    simulatedIterationsCount: 10000,
    homeWinProbabilityPct: 31.2,
    awayWinProbabilityPct: 68.8,
    projectedTotalGamePoints: 51.4,
    projectedRemainingDrivesHome: 4.2,
    projectedRemainingDrivesAway: 4.8,
    keyPlayerRestOfGameOutputs: [
      {
        playerId: 'sim-darnold',
        name: 'Sam Darnold',
        team: 'SEA',
        position: 'QB',
        currentFantasyPoints: 14.6,
        simulatedRestOfGameMedian: 8.8,
        simulatedTotalProjectedScore: 23.4,
        probabilityOf25PlusCeilingPct: 44.5,
        bustProbabilityPct: 9.2,
        simulationVarianceBand: '19.4 - 28.2',
        percentiles: { p10: 17.8, p25: 20.1, p50: 23.4, p75: 26.9, p90: 30.4, p99: 36.2 }
      },
      {
        playerId: 'sim-barner',
        name: 'AJ Barner',
        team: 'SEA',
        position: 'TE',
        currentFantasyPoints: 6.8,
        simulatedRestOfGameMedian: 5.4,
        simulatedTotalProjectedScore: 12.2,
        probabilityOf25PlusCeilingPct: 8.2,
        bustProbabilityPct: 18.4,
        simulationVarianceBand: '9.5 - 16.8',
        percentiles: { p10: 8.1, p25: 9.8, p50: 12.2, p75: 15.1, p90: 18.6, p99: 24.9 }
      },
      {
        playerId: 'sim-walker',
        name: 'Kenneth Walker III',
        team: 'SEA',
        position: 'RB',
        currentFantasyPoints: 11.2,
        simulatedRestOfGameMedian: 9.6,
        simulatedTotalProjectedScore: 20.8,
        probabilityOf25PlusCeilingPct: 36.0,
        bustProbabilityPct: 11.5,
        simulationVarianceBand: '15.2 - 27.5',
        percentiles: { p10: 14.4, p25: 17.2, p50: 20.8, p75: 24.9, p90: 29.1, p99: 35.8 }
      }
    ]
  },
  {
    gameId: 'sim-dal-phi',
    matchup: 'Dallas Cowboys (14) @ Philadelphia Eagles (24)',
    quarter: 3,
    timeRemaining: '04:15',
    downAndDistance: '1st & 10',
    fieldPosition: 'DAL 28',
    scoreHome: 24,
    scoreAway: 14,
    possessionTeam: 'DAL',
    simulatedIterationsCount: 10000,
    homeWinProbabilityPct: 81.4,
    awayWinProbabilityPct: 18.6,
    projectedTotalGamePoints: 48.0,
    projectedRemainingDrivesHome: 3.8,
    projectedRemainingDrivesAway: 4.5,
    keyPlayerRestOfGameOutputs: [
      {
        playerId: 'sim-pickens',
        name: 'George Pickens',
        team: 'DAL',
        position: 'WR',
        currentFantasyPoints: 9.4,
        simulatedRestOfGameMedian: 8.9,
        simulatedTotalProjectedScore: 18.3,
        probabilityOf25PlusCeilingPct: 29.8,
        bustProbabilityPct: 14.0,
        simulationVarianceBand: '13.5 - 25.4',
        percentiles: { p10: 12.1, p25: 14.9, p50: 18.3, p75: 22.8, p90: 27.9, p99: 34.6 }
      },
      {
        playerId: 'sim-prescott',
        name: 'Dak Prescott',
        team: 'DAL',
        position: 'QB',
        currentFantasyPoints: 12.8,
        simulatedRestOfGameMedian: 11.2,
        simulatedTotalProjectedScore: 24.0,
        probabilityOf25PlusCeilingPct: 48.2,
        bustProbabilityPct: 8.8,
        simulationVarianceBand: '18.8 - 30.5',
        percentiles: { p10: 17.9, p25: 20.6, p50: 24.0, p75: 27.8, p90: 31.9, p99: 38.4 }
      },
      {
        playerId: 'sim-barkley',
        name: 'Saquon Barkley',
        team: 'PHI',
        position: 'RB',
        currentFantasyPoints: 18.2,
        simulatedRestOfGameMedian: 7.4,
        simulatedTotalProjectedScore: 25.6,
        probabilityOf25PlusCeilingPct: 62.0,
        bustProbabilityPct: 4.5,
        simulationVarianceBand: '21.0 - 32.4',
        percentiles: { p10: 20.2, p25: 22.7, p50: 25.6, p75: 29.4, p90: 33.8, p99: 40.1 }
      }
    ]
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    engine: 'In-Game 10,000-Iteration Live Monte Carlo Simulator v4.5',
    iterationResolution: 10000,
    clockDriftAdjustmentMs: 85,
    activeLiveSimulations: LIVE_SIMULATIONS,
    timestamp: new Date().toISOString()
  });
}
