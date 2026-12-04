import { NextResponse } from 'next/server';

export interface DriveExpectancyMatchup {
  id: string;
  matchup: string;
  favoriteTeam: string;
  underdogTeam: string;
  homeTeam: string;
  gameTotal: number;
  spread: number;
  favoredStartingFieldPos: {
    team: string;
    avgStartLOS: string; // e.g. "OWN 34.2"
    netYardAdvantage: number; // e.g. +7.4 yds
    touchdownExpectancyPct: number; // e.g. 38.5%
    fieldGoalExpectancyPct: number; // e.g. 26.2%
    expectedPointsPerDrive: number; // e.g. 2.44
    pinnedInside15RiskPct: number; // e.g. 8.5%
    shortFieldOpportunitiesProj: number; // e.g. 3.2 drives starting across midfield
  };
  underdogStartingFieldPos: {
    team: string;
    avgStartLOS: string; // e.g. "OWN 23.8"
    netYardAdvantage: number; // e.g. -7.4 yds
    touchdownExpectancyPct: number; // e.g. 19.4%
    fieldGoalExpectancyPct: number; // e.g. 15.0%
    expectedPointsPerDrive: number; // e.g. 1.28
    pinnedInside15RiskPct: number; // e.g. 28.5%
    shortFieldOpportunitiesProj: number; // e.g. 0.8 drives
  };
  specialTeamsCatalysts: {
    elitePunterPinningUnit: string;
    kickReturnPlaymaker: string;
    specialTeamsDvoaRank: string;
  };
  boostedOffensivePlayers: {
    player: string;
    position: 'QB' | 'RB' | 'WR' | 'TE';
    team: string;
    tdEquityBoostPct: number;
    reason: string;
  }[];
  suffocationWarningOffenses: {
    playerOrUnit: string;
    team: string;
    riskFactor: string;
    takeaway: string;
  }[];
}

export interface DriveExpectancyResponse {
  slateWeek: number;
  macroFieldPositionAverages: {
    nflAvgStartLOS: string;
    nflAvgPointsPerDrive: number;
    pointsDeltaPer10YardsLOS: number;
  };
  matchups: DriveExpectancyMatchup[];
}

export async function GET() {
  const data: DriveExpectancyResponse = {
    slateWeek: 10,
    macroFieldPositionAverages: {
      nflAvgStartLOS: 'OWN 28.2',
      nflAvgPointsPerDrive: 1.88,
      pointsDeltaPer10YardsLOS: +0.64,
    },
    matchups: [
      {
        id: 'det-hou',
        matchup: 'DET @ HOU',
        favoriteTeam: 'DET',
        underdogTeam: 'HOU',
        homeTeam: 'HOU',
        gameTotal: 49.0,
        spread: -3.5,
        favoredStartingFieldPos: {
          team: 'DET',
          avgStartLOS: 'OWN 33.6',
          netYardAdvantage: +7.2,
          touchdownExpectancyPct: 37.2,
          fieldGoalExpectancyPct: 24.5,
          expectedPointsPerDrive: 2.38,
          pinnedInside15RiskPct: 9.2,
          shortFieldOpportunitiesProj: 2.8,
        },
        underdogStartingFieldPos: {
          team: 'HOU',
          avgStartLOS: 'OWN 24.8',
          netYardAdvantage: -7.2,
          touchdownExpectancyPct: 21.0,
          fieldGoalExpectancyPct: 16.5,
          expectedPointsPerDrive: 1.42,
          pinnedInside15RiskPct: 26.4,
          shortFieldOpportunitiesProj: 1.1,
        },
        specialTeamsCatalysts: {
          elitePunterPinningUnit: 'Jack Fox (DET) - 52.8% inside-20 pin rate',
          kickReturnPlaymaker: 'Khalif Raymond (DET) - 14.8 YPR punt return average',
          specialTeamsDvoaRank: 'DET #2 vs HOU #24',
        },
        boostedOffensivePlayers: [
          { player: 'Jahmyr Gibbs', position: 'RB', team: 'DET', tdEquityBoostPct: +24.0, reason: 'Short fields generate high-density red-zone trips inside the 20.' },
          { player: 'David Montgomery', position: 'RB', team: 'DET', tdEquityBoostPct: +28.5, reason: 'Primary goal-line hammer benefiting directly from 2+ short fields.' },
        ],
        suffocationWarningOffenses: [
          { playerOrUnit: 'C.J. Stroud & Houston Offense', team: 'HOU', riskFactor: 'Long-Field Grind', takeaway: 'Forced to march 75+ yards routinely against Detroit disruptive front.' },
        ],
      },
      {
        id: 'phi-dal',
        matchup: 'PHI @ DAL',
        favoriteTeam: 'PHI',
        underdogTeam: 'DAL',
        homeTeam: 'DAL',
        gameTotal: 43.5,
        spread: -7.0,
        favoredStartingFieldPos: {
          team: 'PHI',
          avgStartLOS: 'OWN 35.1',
          netYardAdvantage: +11.4,
          touchdownExpectancyPct: 41.0,
          fieldGoalExpectancyPct: 25.0,
          expectedPointsPerDrive: 2.62,
          pinnedInside15RiskPct: 6.8,
          shortFieldOpportunitiesProj: 3.5,
        },
        underdogStartingFieldPos: {
          team: 'DAL',
          avgStartLOS: 'OWN 22.4',
          netYardAdvantage: -11.4,
          touchdownExpectancyPct: 16.5,
          fieldGoalExpectancyPct: 14.0,
          expectedPointsPerDrive: 1.15,
          pinnedInside15RiskPct: 32.0,
          shortFieldOpportunitiesProj: 0.6,
        },
        specialTeamsCatalysts: {
          elitePunterPinningUnit: 'Braden Mann (PHI) - Top-3 net hangtime',
          kickReturnPlaymaker: 'Cooper DeJean (PHI) - Dynamic punt return burst',
          specialTeamsDvoaRank: 'PHI #4 vs DAL #29',
        },
        boostedOffensivePlayers: [
          { player: 'Saquon Barkley', position: 'RB', team: 'PHI', tdEquityBoostPct: +32.0, reason: 'Massive field position dominance creates multiple drives starting across midfield.' },
          { player: 'Jalen Hurts', position: 'QB', team: 'PHI', tdEquityBoostPct: +26.0, reason: 'Tush Push touchdown opportunities spike with shortened fields.' },
        ],
        suffocationWarningOffenses: [
          { playerOrUnit: 'Cooper Rush / Dallas Pass Offense', team: 'DAL', riskFactor: 'Deep Pin Trap', takeaway: 'Pinned inside own 15 on ~1 in 3 drives, skyrocketing turnover and sack risk.' },
        ],
      },
      {
        id: 'sf-tb',
        matchup: 'SF @ TB',
        favoriteTeam: 'SF',
        underdogTeam: 'TB',
        homeTeam: 'TB',
        gameTotal: 51.0,
        spread: -5.5,
        favoredStartingFieldPos: {
          team: 'SF',
          avgStartLOS: 'OWN 32.0',
          netYardAdvantage: +5.5,
          touchdownExpectancyPct: 35.5,
          fieldGoalExpectancyPct: 22.0,
          expectedPointsPerDrive: 2.24,
          pinnedInside15RiskPct: 11.0,
          shortFieldOpportunitiesProj: 2.4,
        },
        underdogStartingFieldPos: {
          team: 'TB',
          avgStartLOS: 'OWN 26.5',
          netYardAdvantage: -5.5,
          touchdownExpectancyPct: 24.5,
          fieldGoalExpectancyPct: 18.0,
          expectedPointsPerDrive: 1.65,
          pinnedInside15RiskPct: 22.0,
          shortFieldOpportunitiesProj: 1.4,
        },
        specialTeamsCatalysts: {
          elitePunterPinningUnit: 'Mitch Wishnowsky (SF) - Australian directional pooch punting',
          kickReturnPlaymaker: 'Kaden Davis (TB) - Dynamic kickoff coverage edge',
          specialTeamsDvoaRank: 'SF #8 vs TB #18',
        },
        boostedOffensivePlayers: [
          { player: 'Christian McCaffrey', position: 'RB', team: 'SF', tdEquityBoostPct: +22.0, reason: 'Efficient 49ers drives mean 4+ red zone trips guaranteed in favorable climate.' },
        ],
        suffocationWarningOffenses: [
          { playerOrUnit: 'Baker Mayfield & Bucs Backfield', team: 'TB', riskFactor: 'Bosa / Warner Pressure from Deep Territory', takeaway: 'Deep pins prevent explosive downfield playaction to Mike Evans.' },
        ],
      },
    ],
  };

  return NextResponse.json(data);
}
