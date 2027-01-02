import { NextRequest, NextResponse } from 'next/server';
import {
  buildWeek17GameScriptBoard,
  type GameScriptArchetype,
} from '@/lib/quant/gameScriptEngine';

export const dynamic = 'force-dynamic';

const VALID_ARCHETYPES = new Set<GameScriptArchetype | 'ALL'>([
  'ALL',
  'SHOOTOUT_COMPETITIVE',
  'BLOWOUT_FAVORITE_RUN_CLOCK',
  'CONTROLLED_FAVORITE',
  'TRAILING_PASS_FUNNEL',
  'LOW_TOTAL_GRIND',
  'WEATHER_BLOWOUT_RUN',
]);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const teamsParam = searchParams.get('teams') || '';
  const archetypeRaw = (searchParams.get('archetype') || 'ALL').toUpperCase() as
    | GameScriptArchetype
    | 'ALL';
  const query = searchParams.get('q') || '';

  const teams = teamsParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const archetype = VALID_ARCHETYPES.has(archetypeRaw) ? archetypeRaw : 'ALL';

  const result = buildWeek17GameScriptBoard({
    teams,
    archetype,
    query,
  });

  return NextResponse.json(
    {
      ok: true,
      ...result,
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
