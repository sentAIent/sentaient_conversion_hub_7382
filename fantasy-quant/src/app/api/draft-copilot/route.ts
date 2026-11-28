import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface DraftPlayerCandidate {
  id: string;
  name: string;
  position: 'QB' | 'RB' | 'WR' | 'TE';
  team: string;
  adp: number;
  projectedPoints: number;
  vorp: number;
  scarcityAdjustedVorp: number;
  auctionFairValue: number;
  inflationAdjustedMaxBid: number;
  probAvailableNextTurnPct: number;
}

const DRAFT_POOL: DraftPlayerCandidate[] = [
  { id: 'd1', name: 'Bijan Robinson', position: 'RB', team: 'ATL', adp: 3.2, projectedPoints: 318.4, vorp: 98.2, scarcityAdjustedVorp: 112.4, auctionFairValue: 58, inflationAdjustedMaxBid: 64, probAvailableNextTurnPct: 8 },
  { id: 'd2', name: 'CeeDee Lamb', position: 'WR', team: 'DAL', adp: 4.1, projectedPoints: 326.0, vorp: 94.5, scarcityAdjustedVorp: 102.1, auctionFairValue: 56, inflationAdjustedMaxBid: 62, probAvailableNextTurnPct: 12 },
  { id: 'd3', name: 'Breece Hall', position: 'RB', team: 'NYJ', adp: 6.4, projectedPoints: 298.0, vorp: 77.8, scarcityAdjustedVorp: 89.6, auctionFairValue: 49, inflationAdjustedMaxBid: 54, probAvailableNextTurnPct: 21 },
  { id: 'd4', name: 'Amon-Ra St. Brown', position: 'WR', team: 'DET', adp: 7.8, projectedPoints: 304.2, vorp: 72.7, scarcityAdjustedVorp: 78.4, auctionFairValue: 48, inflationAdjustedMaxBid: 53, probAvailableNextTurnPct: 28 },
  { id: 'd5', name: 'Josh Allen', position: 'QB', team: 'BUF', adp: 18.5, projectedPoints: 374.0, vorp: 68.5, scarcityAdjustedVorp: 74.0, auctionFairValue: 34, inflationAdjustedMaxBid: 38, probAvailableNextTurnPct: 64 },
  { id: 'd6', name: 'Trey McBride', position: 'TE', team: 'ARI', adp: 24.0, projectedPoints: 232.0, vorp: 66.2, scarcityAdjustedVorp: 81.5, auctionFairValue: 29, inflationAdjustedMaxBid: 32, probAvailableNextTurnPct: 72 },
  { id: 'd7', name: 'George Pickens', position: 'WR', team: 'DAL', adp: 31.4, projectedPoints: 264.5, vorp: 46.8, scarcityAdjustedVorp: 52.3, auctionFairValue: 24, inflationAdjustedMaxBid: 27, probAvailableNextTurnPct: 84 },
  { id: 'd8', name: 'Sam Darnold', position: 'QB', team: 'SEA', adp: 88.2, projectedPoints: 312.0, vorp: 26.4, scarcityAdjustedVorp: 29.1, auctionFairValue: 9, inflationAdjustedMaxBid: 10, probAvailableNextTurnPct: 97 },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const draftedParam = searchParams.get('drafted') || '';
  const draftedIds = new Set(draftedParam.split(',').filter(Boolean));
  const picksUntilNextTurn = Math.max(1, parseInt(searchParams.get('picksUntilTurn') || '6', 10));
  const remainingLeagueDollars = Math.max(100, parseInt(searchParams.get('remainingBudget') || '1640', 10));

  const available = DRAFT_POOL.filter((p) => !draftedIds.has(p.id));
  const totalBaselineValue = available.reduce((s, p) => s + p.auctionFairValue, 0) || 1;
  const inflationMultiplier = Math.round((remainingLeagueDollars / (totalBaselineValue * 4.5)) * 100) / 100;

  const adjustedPool = available.map((p) => {
    // Markov positional run decay based on picksUntilNextTurn
    const decayFactor = Math.exp(-0.14 * picksUntilNextTurn * (p.position === 'RB' ? 1.25 : 1.0));
    const liveProb = Math.min(99, Math.max(2, Math.round(p.probAvailableNextTurnPct * decayFactor)));
    return {
      ...p,
      probAvailableNextTurnPct: liveProb,
      inflationAdjustedMaxBid: Math.max(1, Math.round(p.auctionFairValue * inflationMultiplier)),
    };
  });

  // Positional run probabilities over next N picks
  const positionalRunForecast = [
    { position: 'RB', expectedTakenNextTurn: +(picksUntilNextTurn * 0.42).toFixed(1), runRiskPct: Math.min(95, Math.round(35 + picksUntilNextTurn * 7.2)) },
    { position: 'WR', expectedTakenNextTurn: +(picksUntilNextTurn * 0.38).toFixed(1), runRiskPct: Math.min(92, Math.round(30 + picksUntilNextTurn * 6.5)) },
    { position: 'QB', expectedTakenNextTurn: +(picksUntilNextTurn * 0.12).toFixed(1), runRiskPct: Math.min(75, Math.round(12 + picksUntilNextTurn * 3.1)) },
    { position: 'TE', expectedTakenNextTurn: +(picksUntilNextTurn * 0.08).toFixed(1), runRiskPct: Math.min(68, Math.round(8 + picksUntilNextTurn * 2.4)) },
  ];

  return NextResponse.json({
    picksUntilNextTurn,
    inflationMultiplier,
    recommendedPick: adjustedPool[0] || null,
    positionalRunForecast,
    availablePlayers: adjustedPool,
  });
}
