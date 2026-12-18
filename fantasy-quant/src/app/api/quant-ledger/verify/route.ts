import { NextResponse } from 'next/server';
import { isAdminRequest, requireAdminSession } from '@/lib/security/adminAuth';
import type { InjuryStatusOverride } from '@/lib/quant/preGameVerificationEngine';
import {
  evaluatePreKickoffWindows,
  getGamesDueForPreKickoffRefresh,
  PreKickoffWindowKind,
} from '@/lib/quant/preKickoffRefreshEngine';
import {
  getQuantLedgerStore,
  recordPreKickoffRefreshLog,
  rerunPreGameVerification,
} from '@/lib/quant/quantLedgerStore';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const isAdmin = await isAdminRequest(request);
  const { searchParams } = new URL(request.url);
  const gameId = searchParams.get('gameId')?.trim();
  const store = getQuantLedgerStore();

  if (!isAdmin) {
    return NextResponse.json({
      ok: true,
      isAdmin: false,
      publishGate: store.verificationReport.publishGate,
      verifiedAtIso: store.verificationReport.verifiedAtIso,
      totalPassesPassed: store.verificationReport.totalPassesPassed,
      totalPassesExecuted: store.verificationReport.totalPassesExecuted,
    });
  }

  if (gameId) {
    const gameReport = store.verificationReport.games.find((g) => g.gameId === gameId);
    if (!gameReport) {
      return NextResponse.json(
        { error: `Game verification not found for gameId=${gameId}` },
        { status: 404 }
      );
    }
    return NextResponse.json({
      ok: true,
      publishGate: store.verificationReport.publishGate,
      verifiedAtIso: store.verificationReport.verifiedAtIso,
      gameReport,
    });
  }

  return NextResponse.json({
    ok: true,
    verificationReport: store.verificationReport,
    preKickoffWindows: evaluatePreKickoffWindows(store.schedule),
    preKickoffRefreshLogs: store.preKickoffRefreshLogs,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json().catch(() => ({}))) as {
      liveSync?: boolean;
      overrides?: InjuryStatusOverride[];
      reconcileOutPlayers?: boolean;
      dryRun?: boolean;
      windowType?: PreKickoffWindowKind;
    };

    const dryRun = body.dryRun === true;

    const result = await rerunPreGameVerification({
      liveSync: Boolean(body.liveSync),
      overrides: Array.isArray(body.overrides) ? body.overrides : [],
      reconcileOutPlayers: body.reconcileOutPlayers !== false,
      dryRun,
    });

    const windowType: PreKickoffWindowKind | undefined =
      body.windowType === 'inactives' || body.windowType === 'warmups'
        ? body.windowType
        : undefined;
    const preKickoffWindows = evaluatePreKickoffWindows(result.schedule);

    if (windowType && !dryRun) {
      const dueGames = getGamesDueForPreKickoffRefresh(result.schedule, windowType);
      recordPreKickoffRefreshLog({
        refreshId: `refresh-${windowType}-${Date.now()}`,
        windowType,
        executedAtIso: new Date().toISOString(),
        gamesEvaluated: result.schedule.length,
        gamesInActiveWindow: dueGames.map((g) => g.gameId),
        publishGate: result.verificationReport.publishGate,
        espnEventsFound: result.liveFeedTelemetry.espnEventsFound,
        injuriesAudited: result.verificationReport.games.reduce(
          (sum, g) => sum + g.injuryReports.length,
          0
        ),
        notes: `Manual ${windowType === 'inactives' ? 'T-90m Official Inactives' : 'T-30m Warmups'} verification executed (${dueGames.length} game(s) currently inside active window).`,
      });
    }

    return NextResponse.json({
      ok: true,
      dryRun: result.dryRun,
      windowType: windowType || null,
      liveFeedTelemetry: result.liveFeedTelemetry,
      verificationReport: result.verificationReport,
      preKickoffWindows,
      preKickoffRefreshLogs: getQuantLedgerStore().preKickoffRefreshLogs,
    });
  } catch (err) {
    console.error('Error executing 5-pass pre-game verification:', err);
    return NextResponse.json(
      { error: 'Unable to execute 5-pass pre-game verification' },
      { status: 500 }
    );
  }
}
