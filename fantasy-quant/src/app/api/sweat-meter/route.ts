import { NextResponse } from 'next/server';

export interface LeagueSweatMatchup {
  id: string;
  teamA: string;
  teamB: string;
  scoreA: number;
  scoreB: number;
  winProbA: number;
  winProbB: number;
  activePlayersLeft: number;
  sweatIndex: number; // 0 - 100 (100 = nailbiter down to last drive)
  currentRedZoneThreat: string;
  highLeverageAlert: string;
}

const SWEAT_MATCHUPS: LeagueSweatMatchup[] = [
  {
    id: 'sweat-1',
    teamA: 'My Fantasy Squad',
    teamB: 'Apex Predator',
    scoreA: 84.6,
    scoreB: 79.2,
    winProbA: 54.2,
    winProbB: 45.8,
    activePlayersLeft: 3,
    sweatIndex: 94,
    currentRedZoneThreat: 'Opponent driving: 2nd & Goal at the 4-yard line',
    highLeverageAlert: 'Touchdown swings opponent to 68% Win Prob. Goal-line stand keeps you at 65% favorite.'
  },
  {
    id: 'sweat-2',
    teamA: 'Touchdown Syndicate',
    teamB: 'Endzone Empire',
    scoreA: 112.4,
    scoreB: 109.8,
    winProbA: 51.0,
    winProbB: 49.0,
    activePlayersLeft: 2,
    sweatIndex: 98,
    currentRedZoneThreat: '4th quarter, 2:14 remaining',
    highLeverageAlert: 'Any catch by Sam LaPorta over 8 yards flips the entire matchup winner.'
  },
  {
    id: 'sweat-3',
    teamA: 'Blitzkrieg Bros',
    teamB: 'Waiver Wire Wizard',
    scoreA: 144.2,
    scoreB: 78.1,
    winProbA: 99.8,
    winProbB: 0.2,
    activePlayersLeft: 1,
    sweatIndex: 4,
    currentRedZoneThreat: 'Garbage time checkdowns',
    highLeverageAlert: 'Mathematical blowout. Zero tilt leverage.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    activeWindow: '4:00 PM Late Afternoon Window',
    engine: 'Real-Time League Sweat & Tilt Tracker v2.6',
    matchups: SWEAT_MATCHUPS
  });
}
