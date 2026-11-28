import { NextResponse } from 'next/server';

export interface ProposedTrade {
  id: string;
  targetManager: string;
  targetTeam: string;
  rationale: string;
  userGives: { player: string; pos: string; ppg: number }[];
  userReceives: { player: string; pos: string; ppg: number }[];
  userNetWeeklyImpact: string;
  targetNetWeeklyImpact: string;
  winWinScore: number; // 0 - 100
  pitchToManager: string;
}

const GENERATED_TRADES: ProposedTrade[] = [
  {
    id: 'tr-1',
    targetManager: 'Apex Predator (Team 4)',
    targetTeam: 'Team 4',
    rationale: 'Team 4 has 4 startable RBs but is currently starting a waiver TE with under 40% route share. You have surplus at TE with AJ Barner and need an RB2 boost.',
    userGives: [
      { player: 'AJ Barner', pos: 'TE', ppg: 12.8 },
      { player: 'Jordan Watkins', pos: 'WR', ppg: 9.6 }
    ],
    userReceives: [
      { player: 'Keaton Mitchell', pos: 'RB', ppg: 13.5 }
    ],
    userNetWeeklyImpact: '+3.8 PPG in Flex / RB2 slot',
    targetNetWeeklyImpact: '+5.4 PPG upgrading from Noah Fant to AJ Barner',
    winWinScore: 94,
    pitchToManager: 'Hey! Saw you are starting a sub-40% route share TE. AJ Barner is getting 83% snaps, goal-line tush pushes, and has cake playoff matchups. Sending you Barner + Watkins for Mitchell—gives you an elite TE1 and gives me an RB piece. Win-win for both our playoff pushes.'
  },
  {
    id: 'tr-2',
    targetManager: 'Touchdown Despair (Team 8)',
    targetTeam: 'Team 8',
    rationale: 'Team 8 is 4-5 and fighting for their playoff life. They cannot afford to hold injured players. You can afford to stash Roman Wilson for Week 11 activation.',
    userGives: [
      { player: 'Isaac TeSlaa', pos: 'WR', ppg: 8.5 }
    ],
    userReceives: [
      { player: 'Roman Wilson', pos: 'WR', ppg: 12.4 }
    ],
    userNetWeeklyImpact: '+3.9 PPG starting Week 11 for playoff run',
    targetNetWeeklyImpact: 'Provides immediate active points in Week 10 must-win matchup',
    winWinScore: 88,
    pitchToManager: 'Saw you need a healthy WR this week with your bye crunch. TeSlaa is playing 71% of snaps in Detroit. I can afford to stash Wilson on my IR until Week 11. Sending 1-for-1 so you get active points right now.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    scannedLeague: 'Synced 12-Team PPR League',
    tradesFound: GENERATED_TRADES.length,
    trades: GENERATED_TRADES
  });
}
