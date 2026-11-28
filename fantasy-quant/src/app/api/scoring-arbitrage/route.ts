import { NextResponse } from 'next/server';

export interface ScoringArbitragePlayer {
  id: string;
  playerName: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  team: string;
  standardPPRRank: number;
  arbitrageAdjustedRank: number;
  rankDelta: number; // e.g. +14 spots
  vorpSurplusScore: number;
  formatSpikeCategory: 'TE PREMIUM (2.0X)' | 'POINT PER FIRST DOWN (PPFD)' | 'SUPERFLEX (2QB WARP)';
  quantArbitrageReason: string;
}

const ARBITRAGE_DATA: ScoringArbitragePlayer[] = [
  {
    id: 'arb-1',
    playerName: 'AJ Barner',
    position: 'TE',
    team: 'SEA',
    standardPPRRank: 114,
    arbitrageAdjustedRank: 72,
    rankDelta: +42,
    vorpSurplusScore: 8.4,
    formatSpikeCategory: 'TE PREMIUM (2.0X)',
    quantArbitrageReason: 'Under 2.0x TE Premium, receiving 5 targets yields 10 raw PPR points before yardage. Rises into weekly must-start flex territory ahead of WR3s.'
  },
  {
    id: 'arb-2',
    playerName: 'David Montgomery',
    position: 'RB',
    team: 'DET',
    standardPPRRank: 48,
    arbitrageAdjustedRank: 26,
    rankDelta: +22,
    vorpSurplusScore: 11.2,
    formatSpikeCategory: 'POINT PER FIRST DOWN (PPFD)',
    quantArbitrageReason: 'Leads league in 3rd & short conversion rate (78%). Generates 4.2 first downs per game (+4.2 raw fantasy points in PPFD), jumping empty PPR volume receivers.'
  },
  {
    id: 'arb-3',
    playerName: 'Sam Darnold',
    position: 'QB',
    team: 'SEA',
    standardPPRRank: 128,
    arbitrageAdjustedRank: 34,
    rankDelta: +94,
    vorpSurplusScore: 16.5,
    formatSpikeCategory: 'SUPERFLEX (2QB WARP)',
    quantArbitrageReason: 'In Superflex, QB scarcity makes reliable 17+ PPG passers more valuable than all but top-12 WRs/RBs. Massive draft and trade pricing arbitrage against vanilla cheat sheets.'
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    week: 10,
    engine: 'Custom Scoring Rule & VORP Arbitrage Matrix v3.2',
    supportedFormats: [
      'Standard PPR',
      'TE Premium (1.5x / 2.0x)',
      'Point Per First Down (PPFD)',
      'Superflex / 2QB'
    ],
    players: ARBITRAGE_DATA
  });
}
