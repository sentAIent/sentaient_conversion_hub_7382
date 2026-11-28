import { NextResponse } from 'next/server';

/**
 * Developer REST API v1: Bivariate Copula Correlation Matrix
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

  const team = searchParams.get('team')?.toUpperCase() || 'DAL';

  const correlationMatrix = {
    team,
    copulaFamily: 'Student-t',
    degreesOfFreedom: 4,
    upperTailDependenceCoefficient: 0.284,
    correlations: [
      { pair: 'QB_PassYds <-> WR1_RecYds', linearPearson: 0.68, copulaTailBoost: 1.18 },
      { pair: 'QB_PassTD <-> WR1_RecTD', linearPearson: 0.52, copulaTailBoost: 1.26 },
      { pair: 'QB_PassYds <-> RB1_RushYds', linearPearson: -0.18, copulaTailBoost: 0.92 },
      { pair: 'WR1_RecYds <-> OppWR1_RecYds', linearPearson: 0.24, copulaTailBoost: 1.14 },
    ],
  };

  return NextResponse.json({
    success: true,
    version: 'v1.0.0',
    timestamp: new Date().toISOString(),
    data: correlationMatrix,
  });
}
