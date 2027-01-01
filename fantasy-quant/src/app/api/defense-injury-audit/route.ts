import { NextRequest, NextResponse } from 'next/server';
import {
  buildFullSeasonDefenseInjuryAudit,
  type DefenseSeverityTier,
} from '@/lib/quant/defenseInjuryAuditEngine';

export const dynamic = 'force-dynamic';

const VALID_SEVERITIES = new Set<DefenseSeverityTier | 'ALL'>([
  'ALL',
  'CRITICAL',
  'SEVERE',
  'MODERATE',
  'LOW',
]);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const teamsParam = searchParams.get('teams') || '';
  const playersParam = searchParams.get('players') || '';
  const severityRaw = (searchParams.get('severity') || 'ALL').toUpperCase() as
    | DefenseSeverityTier
    | 'ALL';
  const starsOnly = searchParams.get('starsOnly') === 'true';
  const query = searchParams.get('q') || '';

  const teams = teamsParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const players = playersParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const severity = VALID_SEVERITIES.has(severityRaw) ? severityRaw : 'ALL';

  const result = buildFullSeasonDefenseInjuryAudit({
    teams,
    players,
    severity,
    starsOnly,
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
