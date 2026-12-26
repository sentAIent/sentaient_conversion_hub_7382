import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/security/adminAuth';
import {
  generateAndRecordWeeklyDiagnostic,
  getWeeklyAutopilotStatus,
  getWeeklyDiagnosticReports,
  runWeeklyAutopilotCycle,
} from '@/lib/quant/quantLedgerStore';

export const dynamic = 'force-dynamic';

type AutopilotMode = 'formulate' | 'pre_kickoff' | 'post_game' | 'full' | 'diagnostics';

function parseMode(val: string | null | undefined): AutopilotMode {
  if (
    val === 'formulate' ||
    val === 'pre_kickoff' ||
    val === 'post_game' ||
    val === 'full' ||
    val === 'diagnostics'
  ) {
    return val;
  }
  return 'full';
}

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const runParam = searchParams.get('run');

  if (runParam) {
    const mode = parseMode(runParam);
    const forceWeekRaw = searchParams.get('forceWeek');
    const forceWeek = forceWeekRaw ? parseInt(forceWeekRaw, 10) : undefined;
    if (mode === 'diagnostics') {
      const diag = generateAndRecordWeeklyDiagnostic({
        week: forceWeek && Number.isFinite(forceWeek) ? forceWeek : undefined,
        dryRun: searchParams.get('dryRun') === 'true',
      });
      return NextResponse.json({
        ok: true,
        diagnostic: diag.report,
        shadowUpdated: diag.shadowUpdated,
        takeawaysAdded: diag.takeawaysAdded,
        status: getWeeklyAutopilotStatus(),
      });
    }
    const result = await runWeeklyAutopilotCycle({
      mode,
      forceWeek: forceWeek && Number.isFinite(forceWeek) ? forceWeek : undefined,
      liveSync: searchParams.get('liveSync') !== 'false',
      dryRun: searchParams.get('dryRun') === 'true',
    });
    return NextResponse.json({
      ok: true,
      ...result,
    });
  }

  return NextResponse.json({
    ok: true,
    status: getWeeklyAutopilotStatus(),
    diagnostics: getWeeklyDiagnosticReports(),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  let body: {
    mode?: string;
    forceWeek?: number;
    liveSync?: boolean;
    dryRun?: boolean;
  } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  const mode = parseMode(body.mode);
  const forceWeek =
    typeof body.forceWeek === 'number' && Number.isFinite(body.forceWeek)
      ? Math.max(1, Math.min(22, Math.floor(body.forceWeek)))
      : undefined;

  if (mode === 'diagnostics') {
    const diag = generateAndRecordWeeklyDiagnostic({
      week: forceWeek,
      dryRun: Boolean(body.dryRun),
    });
    return NextResponse.json({
      ok: true,
      diagnostic: diag.report,
      shadowUpdated: diag.shadowUpdated,
      takeawaysAdded: diag.takeawaysAdded,
      diagnostics: getWeeklyDiagnosticReports(),
      status: getWeeklyAutopilotStatus(),
    });
  }

  const result = await runWeeklyAutopilotCycle({
    mode,
    forceWeek,
    liveSync: body.liveSync !== false,
    dryRun: Boolean(body.dryRun),
  });

  return NextResponse.json({
    ok: true,
    ...result,
    diagnostics: getWeeklyDiagnosticReports(),
  });
}
