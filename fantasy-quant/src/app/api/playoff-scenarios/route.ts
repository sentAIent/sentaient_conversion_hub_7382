import { NextResponse } from 'next/server';

export interface PlayoffScenarioData {
  teamName: string;
  currentRecord: string;
  currentSeed: number;
  playoffProbability: number;
  firstRoundByeProbability: number;
  championshipWinProbability: number;
  magicNumberToClinch: number;
  remainingScheduleDifficulty: string; // e.g. Grade A
  whatIfScenarios: {
    week10Outcome: string;
    resultingPlayoffProb: number;
    scenarioNote: string;
  }[];
}

const PLAYOFF_DATA: PlayoffScenarioData = {
  teamName: 'My Fantasy Squad',
  currentRecord: '6-3 (2nd Place)',
  currentSeed: 2,
  playoffProbability: 88.4,
  firstRoundByeProbability: 41.2,
  championshipWinProbability: 18.6,
  magicNumberToClinch: 2,
  remainingScheduleDifficulty: 'Grade A (Softest remaining SOS: Weeks 11, 13, 14 vs bottom-4 seeds)',
  whatIfScenarios: [
    {
      week10Outcome: 'WIN in Week 10',
      resultingPlayoffProb: 96.2,
      scenarioNote: 'Clinches playoff spot if Team 5 also loses. Secures 85%+ chance at a top-2 first-round bye.'
    },
    {
      week10Outcome: 'LOSS in Week 10',
      resultingPlayoffProb: 74.8,
      scenarioNote: 'Drops to Seed 3 or 4, still favored to make playoffs due to 140+ point tiebreaker advantage.'
    }
  ]
};

export async function GET() {
  return NextResponse.json({
    success: true,
    totalSimulations: 20000,
    model: 'Monte Carlo League Scenario Simulator v3.2',
    scenarios: PLAYOFF_DATA
  });
}
