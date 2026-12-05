import { NextResponse } from 'next/server';
import { clearMemories } from '@/lib/companion-memory';
import { recordEnterpriseAuditEvent } from '@/lib/enterprise-agent';

/**
 * Self-serve account & user data deletion endpoint required for
 * Apple App Store Guideline 5.1.1(v) and Google Play Account Deletion policy.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userId = String(body.userId || '').trim();
    const confirm = body.confirm === true;

    if (!userId || !confirm) {
      return NextResponse.json(
        { error: 'Explicit userId and confirm=true are required to delete account data.' },
        { status: 400 }
      );
    }

    clearMemories(userId);
    recordEnterpriseAuditEvent(String(body.tenantId || 'default'), 'interaction', {
      action: 'account_deleted',
      userId,
    });

    // If Supabase service role is configured, purge user auth record as well
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    let remoteDeleted = false;

    if (supabaseUrl && serviceRoleKey && userId !== 'local-demo-user') {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        const admin = createClient(supabaseUrl, serviceRoleKey);
        const { error } = await admin.auth.admin.deleteUser(userId);
        remoteDeleted = !error;
      } catch (err) {
        console.warn('[Account Delete] Remote auth purge skipped/failed:', err);
      }
    }

    return NextResponse.json({
      deleted: true,
      userId,
      remoteDeleted,
      deletedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Account deletion failed' },
      { status: 500 }
    );
  }
}
