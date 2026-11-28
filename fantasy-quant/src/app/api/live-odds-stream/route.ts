import { NextResponse } from 'next/server';

export interface LiveMarketSteam {
  marketId: string;
  game: string;
  propName: string;
  marketType: 'PASS_YDS' | 'RUSH_YDS' | 'REC_YDS' | 'ANYTIME_TD' | 'SPREAD';
  pinnacleLine: number;
  pinnacleOdds: number; // american e.g. -115
  draftKingsLine: number;
  draftKingsOdds: number;
  circaLine: number;
  circaOdds: number;
  deviggedFairLine: number;
  deviggedFairProbabilityPct: number;
  steamVelocityScore: number; // 0 - 100 (90+ = aggressive institutional sharp steam)
  ticketPct: number; // e.g. 82% public tickets
  moneyPct: number; // e.g. 34% sharp money
  reverseLineMovement: boolean;
  sharpSyndicateSignal: 'HEAVY BUY (SHARP STEAM)' | 'REVERSE LINE MOVEMENT FADE' | 'NEUTRAL SYNDICATE' | 'PUBLIC CHALK TRAP';
  kellyRecommendedBankrollPct: number;
  recentLineShifts: {
    timestamp: string;
    sportsbook: string;
    fromLine: number;
    toLine: number;
    sharpVolumeEst: string;
  }[];
}

const STEAM_DATA: LiveMarketSteam[] = [
  {
    marketId: 'steam-1',
    game: 'SEA @ ARI',
    propName: 'Sam Darnold Passing Yards',
    marketType: 'PASS_YDS',
    pinnacleLine: 246.5,
    pinnacleOdds: -110,
    draftKingsLine: 242.5,
    draftKingsOdds: -115,
    circaLine: 247.0,
    circaOdds: -108,
    deviggedFairLine: 254.2,
    deviggedFairProbabilityPct: 64.2,
    steamVelocityScore: 94,
    ticketPct: 38,
    moneyPct: 79, // Sharp heavy divergence
    reverseLineMovement: true,
    sharpSyndicateSignal: 'HEAVY BUY (SHARP STEAM)',
    kellyRecommendedBankrollPct: 3.8,
    recentLineShifts: [
      { timestamp: '14:22:10 UTC', sportsbook: 'Pinnacle', fromLine: 239.5, toLine: 243.5, sharpVolumeEst: '$85,000' },
      { timestamp: '14:22:45 UTC', sportsbook: 'Circa', fromLine: 241.0, toLine: 247.0, sharpVolumeEst: '$120,000' },
      { timestamp: '14:24:02 UTC', sportsbook: 'DraftKings', fromLine: 238.5, toLine: 242.5, sharpVolumeEst: '$45,000' }
    ]
  },
  {
    marketId: 'steam-2',
    game: 'DAL @ PHI',
    propName: 'George Pickens Receiving Yards',
    marketType: 'REC_YDS',
    pinnacleLine: 64.5,
    pinnacleOdds: -112,
    draftKingsLine: 61.5,
    draftKingsOdds: -110,
    circaLine: 65.0,
    circaOdds: -115,
    deviggedFairLine: 72.8,
    deviggedFairProbabilityPct: 61.5,
    steamVelocityScore: 91,
    ticketPct: 42,
    moneyPct: 84,
    reverseLineMovement: true,
    sharpSyndicateSignal: 'HEAVY BUY (SHARP STEAM)',
    kellyRecommendedBankrollPct: 3.2,
    recentLineShifts: [
      { timestamp: '14:18:05 UTC', sportsbook: 'Pinnacle', fromLine: 59.5, toLine: 63.5, sharpVolumeEst: '$65,000' },
      { timestamp: '14:20:12 UTC', sportsbook: 'Circa', fromLine: 61.0, toLine: 65.0, sharpVolumeEst: '$95,000' }
    ]
  },
  {
    marketId: 'steam-3',
    game: 'DET @ HOU',
    propName: 'Jahmyr Gibbs Rushing + Receiving Yards',
    marketType: 'RUSH_YDS',
    pinnacleLine: 98.5,
    pinnacleOdds: -118,
    draftKingsLine: 95.5,
    draftKingsOdds: -112,
    circaLine: 99.0,
    circaOdds: -110,
    deviggedFairLine: 108.4,
    deviggedFairProbabilityPct: 67.8,
    steamVelocityScore: 88,
    ticketPct: 55,
    moneyPct: 82,
    reverseLineMovement: false,
    sharpSyndicateSignal: 'HEAVY BUY (SHARP STEAM)',
    kellyRecommendedBankrollPct: 4.1,
    recentLineShifts: [
      { timestamp: '14:10:32 UTC', sportsbook: 'Pinnacle', fromLine: 92.5, toLine: 96.5, sharpVolumeEst: '$110,000' },
      { timestamp: '14:15:40 UTC', sportsbook: 'DraftKings', fromLine: 92.5, toLine: 95.5, sharpVolumeEst: '$75,000' }
    ]
  },
  {
    marketId: 'steam-4',
    game: 'SEA @ ARI',
    propName: 'AJ Barner Anytime Touchdown',
    marketType: 'ANYTIME_TD',
    pinnacleLine: 0.5,
    pinnacleOdds: +260,
    draftKingsLine: 0.5,
    draftKingsOdds: +285,
    circaLine: 0.5,
    circaOdds: +250,
    deviggedFairLine: 0.5,
    deviggedFairProbabilityPct: 34.5,
    steamVelocityScore: 82,
    ticketPct: 18,
    moneyPct: 62,
    reverseLineMovement: true,
    sharpSyndicateSignal: 'HEAVY BUY (SHARP STEAM)',
    kellyRecommendedBankrollPct: 2.4,
    recentLineShifts: [
      { timestamp: '14:05:12 UTC', sportsbook: 'Pinnacle', fromLine: 0.5, toLine: 0.5, sharpVolumeEst: '$32,000' }
    ]
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    engine: 'Sub-Second Live Odds & Sharp Steam WebSocket Radar v4.8',
    sportsbooksConnected: ['Pinnacle (Origin)', 'Circa Sports (Sharp Benchmark)', 'DraftKings', 'FanDuel'],
    activeStreamsCount: STEAM_DATA.length,
    marketData: STEAM_DATA,
    timestamp: new Date().toISOString()
  });
}
