import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import type { DiscrepancyCategory } from '@/lib/quant/discrepancyResolutionEngine';
import {
  getDiscrepancyReports,
  getUserFollowupNotifications,
  markUserNotificationRead,
  submitAutonomousDiscrepancyReport,
} from '@/lib/quant/quantLedgerStore';

export const dynamic = 'force-dynamic';

const VALID_CATEGORIES = new Set<DiscrepancyCategory>([
  'ROSTER_TEAM_MISMATCH',
  'INJURY_STATUS_ERROR',
  'DEPTH_CHART_STARTER',
  'ODDS_LINE_DISCREPANCY',
  'PROJECTION_ANOMALY',
  'GENERAL_FEEDBACK',
]);

async function resolveOptionalUser(): Promise<{
  userId: string | null;
  userEmail: string | null;
  userName: string | null;
}> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !supabaseAnonKey) {
    return { userId: null, userEmail: null, userName: null };
  }
  try {
    const cookieStore = await cookies();
    const ssrClient = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {
          // Read-only inside route handler
        },
      },
    });
    const {
      data: { user },
    } = await ssrClient.auth.getUser();
    if (!user) return { userId: null, userEmail: null, userName: null };
    const metaName =
      typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : typeof user.user_metadata?.name === 'string'
          ? user.user_metadata.name
          : null;
    return {
      userId: user.id,
      userEmail: user.email || null,
      userName: metaName,
    };
  } catch {
    return { userId: null, userEmail: null, userName: null };
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get('scope');
  const sessionToken = searchParams.get('sessionToken')?.trim() || '';

  if (scope === 'admin') {
    const auth = await requireAdminSession(request);
    if (!auth.ok) return auth.response;
    const reports = getDiscrepancyReports({ isAdmin: true });
    return NextResponse.json({
      ok: true,
      scope: 'admin',
      reports,
      total: reports.length,
    });
  }

  const user = await resolveOptionalUser();
  const reports = getDiscrepancyReports({
    sessionToken,
    userEmail: user.userEmail,
  });
  const notifications = getUserFollowupNotifications({
    sessionToken,
    userEmail: user.userEmail,
  });
  const unreadCount = notifications.filter((n) => !n.read).length;

  return NextResponse.json({
    ok: true,
    reports,
    notifications,
    unreadCount,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      sessionToken?: string;
      userEmail?: string;
      userName?: string;
      pagePath?: string;
      gameId?: string;
      playerName?: string;
      teamClaimedWrong?: string;
      category?: DiscrepancyCategory;
      description?: string;
    };

    const description = body.description?.trim() || '';
    if (description.length < 6) {
      return NextResponse.json(
        { error: 'Please provide at least 6 characters describing the discrepancy or feedback.' },
        { status: 400 }
      );
    }

    const category: DiscrepancyCategory =
      body.category && VALID_CATEGORIES.has(body.category)
        ? body.category
        : 'ROSTER_TEAM_MISMATCH';

    const sessionToken = body.sessionToken?.trim() || `anon-${Date.now().toString(36)}`;
    const authUser = await resolveOptionalUser();
    const userEmail = body.userEmail?.trim() || authUser.userEmail;
    const userName = body.userName?.trim() || authUser.userName;

    const { report, notification, verificationReport } =
      await submitAutonomousDiscrepancyReport({
        userId: authUser.userId,
        userEmail,
        userName,
        sessionToken,
        pagePath: body.pagePath || '/',
        gameId: body.gameId?.trim() || null,
        playerName: body.playerName?.trim() || null,
        teamClaimedWrong: body.teamClaimedWrong?.trim() || null,
        category,
        description,
      });

    const supabase = getServiceSupabase();
    if (supabase) {
      await supabase
        .from('quant_discrepancy_reports')
        .upsert(
          {
            report_id: report.reportId,
            user_id: report.userId,
            user_email: report.userEmail,
            user_name: report.userName,
            session_token: report.sessionToken,
            page_path: report.pagePath,
            game_id: report.gameId,
            player_name: report.playerName,
            team_claimed_wrong: report.teamClaimedWrong,
            category: report.category,
            description: report.description,
            status: report.status,
            investigation_log_json: report.investigationLog,
            canonical_finding_json: report.canonicalFinding,
            resolution_action: report.resolutionAction,
            admin_takeaway_id: report.adminTakeawayId,
            followup_message: report.followupMessage,
            followup_delivery_status: report.followupDeliveryStatus,
            followup_sent_at: report.followupSentAt,
            resolved_at: report.resolvedAt,
            created_at: report.createdAt,
          },
          { onConflict: 'report_id' }
        );

      await supabase
        .from('quant_user_notifications')
        .upsert(
          {
            notification_id: notification.notificationId,
            user_id: notification.userId,
            user_email: notification.userEmail,
            session_token: notification.sessionToken,
            report_id: notification.reportId,
            title: notification.title,
            body: notification.body,
            status_badge: notification.statusBadge,
            read: notification.read,
            created_at: notification.createdAt,
          },
          { onConflict: 'notification_id' }
        );
    }

    return NextResponse.json({
      ok: true,
      report,
      notification,
      verificationPublishGate: verificationReport.publishGate,
    });
  } catch (err) {
    console.error('Discrepancy POST error:', err);
    return NextResponse.json(
      { error: 'Unable to investigate discrepancy report at this time.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      notificationId?: string;
      sessionToken?: string;
    };
    const notificationId = body.notificationId?.trim();
    if (!notificationId) {
      return NextResponse.json({ error: 'notificationId is required' }, { status: 400 });
    }

    const user = await resolveOptionalUser();
    const updated = markUserNotificationRead(notificationId, {
      sessionToken: body.sessionToken?.trim(),
      userEmail: user.userEmail,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }

    const supabase = getServiceSupabase();
    if (supabase) {
      await supabase
        .from('quant_user_notifications')
        .update({ read: true })
        .eq('notification_id', updated.notificationId);
    }

    return NextResponse.json({
      ok: true,
      notification: updated,
    });
  } catch (err) {
    console.error('Discrepancy PATCH error:', err);
    return NextResponse.json(
      { error: 'Unable to update notification state.' },
      { status: 500 }
    );
  }
}
