import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { gradeGameAndPersist } from '@/lib/quant/quantLedgerStore';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const gameId = typeof body.gameId === 'string' ? body.gameId.trim() : '';
    const dryRun = body.dryRun !== false; // Default dryRun=true for safe public simulation; dryRun=false requires admin

    if (!gameId) {
      return NextResponse.json({ error: 'Missing required gameId' }, { status: 400 });
    }

    if (!dryRun) {
      const auth = await requireAdminSession(request);
      if (!auth.ok) return auth.response;
    }

    const awayScore =
      body.awayScore !== undefined && Number.isFinite(Number(body.awayScore))
        ? Number(body.awayScore)
        : undefined;
    const homeScore =
      body.homeScore !== undefined && Number.isFinite(Number(body.homeScore))
        ? Number(body.homeScore)
        : undefined;

    const result = await gradeGameAndPersist(gameId, {
      dryRun,
      awayScore,
      homeScore,
    });

    if (!result) {
      return NextResponse.json({ error: `Game ${gameId} not found in Week 14 slate` }, { status: 404 });
    }

    return NextResponse.json({
      status: 'success',
      ...result,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to grade completed game' },
      { status: 500 }
    );
  }
}
