import { NextResponse } from 'next/server';

/**
 * Developer REST API v1: Devigged Odds & Sharp Steam
 * 
 * Authentication: Header `x-api-key: <key>` or query `?api_key=<key>`
 */

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const apiKey = request.headers.get('x-api-key') || searchParams.get('api_key');

  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized: Missing required API key in header x-api-key' },
      { status: 401 }
    );
  }

  const markets = [
    {
      player: 'George Pickens',
      team: 'DAL',
      opponent: 'WAS',
      market: 'Receiving Yards Over 72.5',
      consensusAmerican: -110,
      deviggedFairAmerican: -128,
      fairWinProbability: 0.5614,
      sharpEdgePct: 6.4,
      isReverseLineMovement: true,
      suggestedKellyQuarterFraction: 0.024,
    },
    {
      player: 'Sam Darnold',
      team: 'SEA',
      opponent: 'ARI',
      market: 'Passing Yards Over 242.5',
      consensusAmerican: -115,
      deviggedFairAmerican: -134,
      fairWinProbability: 0.5726,
      sharpEdgePct: 5.8,
      isReverseLineMovement: true,
      suggestedKellyQuarterFraction: 0.021,
    },
    {
      player: 'Bijan Robinson',
      team: 'ATL',
      opponent: 'CAR',
      market: 'Rushing Yards Over 84.5',
      consensusAmerican: -112,
      deviggedFairAmerican: -125,
      fairWinProbability: 0.5555,
      sharpEdgePct: 4.9,
      isReverseLineMovement: false,
      suggestedKellyQuarterFraction: 0.018,
    },
  ];

  return NextResponse.json({
    success: true,
    version: 'v1.0.0',
    timestamp: new Date().toISOString(),
    marketsCount: markets.length,
    data: markets,
  });
}
