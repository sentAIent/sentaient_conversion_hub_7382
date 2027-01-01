import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/security/adminAuth';
import {
  buildPublicAutonomousWeekSlate,
  buildPublicWeek17QbProjections,
  buildVerifiedWeek17QbProjections,
  resolveCurrentNflWeek,
} from '@/lib/quant/autonomousWeeklyEngine';
import {
  buildPublicWeek17SkillProjections,
  buildVerifiedWeek17SkillProjections,
} from '@/lib/quant/effectiveMatchupEngine';
import {
  getAllAutonomousWeekSlates,
  getAutonomousWeekSlate,
  getWeeklyDiagnosticReports,
} from '@/lib/quant/quantLedgerStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const cal = resolveCurrentNflWeek();
  const seasonRaw = searchParams.get('season');
  const weekRaw = searchParams.get('week');

  const season = seasonRaw ? parseInt(seasonRaw, 10) : cal.season;
  const week = weekRaw ? parseInt(weekRaw, 10) : cal.week;

  const slate = getAutonomousWeekSlate(season, week);
  const allSlates = getAllAutonomousWeekSlates();
  const isAdmin = await isAdminRequest(request);

  if (!slate) {
    return NextResponse.json(
      {
        ok: false,
        error: `No autonomous slate loaded for ${season} Week ${week}`,
        availableWeeks: allSlates.map((s) => ({ season: s.season, week: s.week, slateKey: s.slateKey })),
      },
      { status: 404 }
    );
  }

  if (!isAdmin) {
    return NextResponse.json({
      ok: true,
      isAdmin: false,
      publicSlate: buildPublicAutonomousWeekSlate(slate),
      qbProjections: week === 17 ? buildPublicWeek17QbProjections(slate) : [],
      skillProjections: week === 17 ? buildPublicWeek17SkillProjections(slate) : null,
    });
  }

  const diagnosticReport =
    getWeeklyDiagnosticReports().find((r) => r.season === season && r.week === week) || null;

  return NextResponse.json({
    ok: true,
    isAdmin: true,
    slate,
    qbProjections: week === 17 ? buildVerifiedWeek17QbProjections(slate) : [],
    skillProjections: week === 17 ? buildVerifiedWeek17SkillProjections(slate) : null,
    diagnosticReport,
    availableWeeks: allSlates.map((s) => ({
      season: s.season,
      week: s.week,
      slateKey: s.slateKey,
      displayWeekLabel: s.displayWeekLabel,
    })),
  });
}
