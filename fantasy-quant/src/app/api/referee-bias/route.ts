import { NextResponse } from 'next/server';

export interface RefereeCrewProfile {
  id: string;
  headReferee: string;
  assignedGame: string;
  crewOffensiveHoldingRateRank: string; // e.g. "#1 Strict in NFL (4.2 flags/game)"
  holdingRateDeltaVsAveragePct: number; // +38.5%
  defensivePassInterferenceFlagsPerGame: number; // e.g. 2.4 DPI flags
  homeTeamPointDifferentialSwing: number; // e.g. +3.2 pts
  gameTotalUnderRatePct: number; // e.g. 64.0% Under hit rate
  quantFantasyDirectives: {
    runningGameImpact: string;
    passingAirYardsImpact: string;
    bettingVerdict: string;
  };
}

const REFEREE_DATA: RefereeCrewProfile[] = [
  {
    id: 'ref-1',
    headReferee: 'Brad Allen',
    assignedGame: 'PIT @ CLE',
    crewOffensiveHoldingRateRank: '#1 Highest Penalty Rate in NFL',
    holdingRateDeltaVsAveragePct: +38.5,
    defensivePassInterferenceFlagsPerGame: 2.4,
    homeTeamPointDifferentialSwing: +3.2,
    gameTotalUnderRatePct: 65.5,
    quantFantasyDirectives: {
      runningGameImpact: 'Severe penalty risk for outside zone runs. High probability of 15+ yard explosive runs called back by holding.',
      passingAirYardsImpact: 'Throws frequent downfield DPI flags. Offenses get ball spotted at the 1-yard line without awarding fantasy yardage to receivers.',
      bettingVerdict: 'Strong lean toward the UNDER (37.5). Brad Allen crew averages 4.8 fewer offensive plays due to penalty resets.'
    }
  },
  {
    id: 'ref-2',
    headReferee: 'Carl Cheffers',
    assignedGame: 'PHI @ DAL',
    crewOffensiveHoldingRateRank: '#3 Most Flags per Game',
    holdingRateDeltaVsAveragePct: +24.0,
    defensivePassInterferenceFlagsPerGame: 1.8,
    homeTeamPointDifferentialSwing: +1.4,
    gameTotalUnderRatePct: 58.0,
    quantFantasyDirectives: {
      runningGameImpact: 'Strict on interior line movement and false starts; hurts cadence for tush-push short yardage sneaks.',
      passingAirYardsImpact: 'Strict illegal contact calls beyond 5 yards; benefits slot receivers getting free releases.',
      bettingVerdict: 'Expect high red zone penalty resets; boosts field goal attempts over offensive touchdowns.'
    }
  },
  {
    id: 'ref-3',
    headReferee: 'Shawn Smith',
    assignedGame: 'DET @ HOU',
    crewOffensiveHoldingRateRank: '#17 (Let Them Play - Lowest Flags)',
    holdingRateDeltaVsAveragePct: -22.0,
    defensivePassInterferenceFlagsPerGame: 0.8,
    homeTeamPointDifferentialSwing: +0.2,
    gameTotalUnderRatePct: 38.0,
    quantFantasyDirectives: {
      runningGameImpact: 'Clean open track; offensive linemen rarely penalized for aggressive second-level blocks.',
      passingAirYardsImpact: 'Minimal ticky-tack whistles. High game pacing with prolonged uninterrupted drives.',
      bettingVerdict: 'Pristine environment for shootout totals and heavy fantasy production. Smash the OVER.'
    }
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'NFL Officiating Crew Tendencies & Penalty Bias Engine v3.0',
    crewsTracked: REFEREE_DATA.length,
    crews: REFEREE_DATA
  });
}
