import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/security/adminAuth';
import {
  applyWalkForwardCalibration,
  getQuantLedgerStore,
} from '@/lib/quant/quantLedgerStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const weekParam = searchParams.get('week');
  const store = getQuantLedgerStore();
  const report = store.walkForwardReport;

  if (weekParam) {
    const wkNum = Number.parseInt(weekParam, 10);
    if (!Number.isFinite(wkNum) || wkNum < 1 || wkNum > 13) {
      return NextResponse.json(
        { error: 'Query param week must be an integer between 1 and 13' },
        { status: 400 }
      );
    }
    const baselineWeek = report.baselineWeekly.find((w) => w.week === wkNum) || null;
    const calibratedWeek = report.calibratedWeekly.find((w) => w.week === wkNum) || null;
    return NextResponse.json({
      ok: true,
      week: wkNum,
      calibrationSummary: report.calibrationSummary,
      baselineWeek,
      calibratedWeek,
      featureDiagnostics: report.featureDiagnostics,
      governanceEvaluation: report.governanceEvaluation,
    });
  }

  return NextResponse.json({
    ok: true,
    walkForwardReport: report,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      dryRun?: boolean;
      applyToModel?: boolean;
    };

    const wantsPersist = body.dryRun === false || body.applyToModel === true;
    const dryRun = !wantsPersist;

    const result = applyWalkForwardCalibration({ dryRun });
    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    console.error('Walk-forward calibration failed:', err);
    return NextResponse.json(
      { error: 'Unable to run walk-forward calibration' },
      { status: 500 }
    );
  }
}
