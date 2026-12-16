import { NextResponse } from 'next/server';
import { buildLiveModelComparisonPayload } from '@/lib/quant/liveModelComparisonEngine';
import { getQuantLedgerStore } from '@/lib/quant/quantLedgerStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const gameId = searchParams.get('gameId')?.trim() || undefined;
    const skipNetwork = searchParams.get('skipNetwork') === '1';

    const store = getQuantLedgerStore();
    const payload = await buildLiveModelComparisonPayload(
      store.schedule,
      store.bets,
      store.fantasy,
      { gameId, skipNetwork }
    );

    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err) {
    console.error('Live model comparison API error:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to compute real-time model vs live comparison' },
      { status: 500 }
    );
  }
}
