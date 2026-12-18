import { NextResponse } from 'next/server';
import { isAdminRequest, requireAdminSession } from '@/lib/security/adminAuth';
import {
  getWeek15MultiModelState,
  gradeWeek15GameAcrossModels,
} from '@/lib/quant/quantLedgerStore';
import { buildPublicWeek15Slate } from '@/lib/quant/week15MultiModelEngine';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slot = searchParams.get('slot')?.trim().toUpperCase();
  const state = getWeek15MultiModelState();
  const isAdmin = await isAdminRequest(request);

  if (!isAdmin) {
    const publicSlate = buildPublicWeek15Slate(state);
    if (slot && slot !== 'ALL') {
      return NextResponse.json({
        ok: true,
        isAdmin: false,
        slotFilter: slot,
        publicSlate: {
          ...publicSlate,
          games: publicSlate.games.filter((g) => g.slot === slot),
          players: publicSlate.players.filter((p) => p.slot === slot),
        },
      });
    }
    return NextResponse.json({
      ok: true,
      isAdmin: false,
      publicSlate,
    });
  }

  if (slot && slot !== 'ALL') {
    const filteredGames = state.gameComparisons.filter((g) => g.slot === slot);
    const filteredPlayers = state.playerComparisons.filter((p) => p.slot === slot);
    return NextResponse.json({
      ok: true,
      isAdmin: true,
      slotFilter: slot,
      state: {
        ...state,
        gameComparisons: filteredGames,
        playerComparisons: filteredPlayers,
      },
    });
  }

  return NextResponse.json({
    ok: true,
    isAdmin: true,
    state,
  });
}

interface GradeWeek15Body {
  gameId?: string;
  awayScore?: number;
  homeScore?: number;
  playerActuals?: Record<string, { actualPropValue?: number; actualPpr?: number }>;
}

export async function POST(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) {
    return auth.response;
  }

  let body: GradeWeek15Body;
  try {
    body = (await request.json()) as GradeWeek15Body;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body' },
      { status: 400 }
    );
  }

  const gameId = typeof body.gameId === 'string' ? body.gameId.trim() : '';
  if (!gameId) {
    return NextResponse.json(
      { ok: false, error: 'Missing required gameId' },
      { status: 400 }
    );
  }

  if (
    typeof body.awayScore !== 'number' ||
    !Number.isFinite(body.awayScore) ||
    body.awayScore < 0 ||
    typeof body.homeScore !== 'number' ||
    !Number.isFinite(body.homeScore) ||
    body.homeScore < 0
  ) {
    return NextResponse.json(
      { ok: false, error: 'awayScore and homeScore must be non-negative numbers' },
      { status: 400 }
    );
  }

  const currentState = getWeek15MultiModelState();
  const exists = currentState.gameComparisons.some((g) => g.gameId === gameId);
  if (!exists) {
    return NextResponse.json(
      { ok: false, error: `Unknown Week 15 gameId: ${gameId}` },
      { status: 404 }
    );
  }

  const updated = gradeWeek15GameAcrossModels({
    gameId,
    awayScore: Math.round(body.awayScore),
    homeScore: Math.round(body.homeScore),
    playerActuals: body.playerActuals,
  });

  return NextResponse.json({
    ok: true,
    gradedGameId: gameId,
    gradedBy: auth.userId,
    state: updated,
  });
}
