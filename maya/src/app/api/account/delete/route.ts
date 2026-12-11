import { NextResponse } from 'next/server';
import { clearMemories } from '@/lib/companion-memory';
import { recordEnterpriseAuditEvent } from '@/lib/enterprise-agent';

/**
 * Self-serve account & user data deletion endpoint required for
 * Apple App Store Guideline 5.1.1(v) and Google Play Account Deletion policy.
 * Enforces verified Bearer identity ownership when auth backend is configured.
 */
async function resolveVerifiedUser(req: Request): Promise<{
  verified: boolean;
  uid: string | null;
  authConfigured: boolean;
}> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const authConfigured = Boolean(supabaseUrl && (serviceRoleKey || anonKey));

  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { verified: false, uid: null, authConfigured };
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.length < 16) {
    return { verified: false, uid: null, authConfigured };
  }

  if (!authConfigured || !supabaseUrl) {
    return { verified: false, uid: null, authConfigured: false };
  }

  try {
    const apiKey = serviceRoleKey || anonKey || '';
    const res = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/auth/v1/user`, {
      headers: { apikey: apiKey, Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { verified: false, uid: null, authConfigured: true };
    const user = await res.json();
    return { verified: Boolean(user?.id), uid: user?.id || null, authConfigured: true };
  } catch {
    return { verified: false, uid: null, authConfigured: true };
  }
}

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

    const identity = await resolveVerifiedUser(req);
    if (identity.authConfigured && userId !== 'local-demo-user') {
      if (!identity.verified) {
        return NextResponse.json({ error: 'Unauthorized: valid Bearer token required.' }, { status: 401 });
      }
      if (identity.uid !== userId) {
        return NextResponse.json({ error: 'Forbidden: cannot delete another account.' }, { status: 403 });
      }
    }

    clearMemories(userId);
    recordEnterpriseAuditEvent(String(body.tenantId || 'default'), 'interaction', {
      action: 'account_deleted',
      userId,
    });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    let remoteDeleted = false;

    if (supabaseUrl && serviceRoleKey && userId !== 'local-demo-user' && identity.verified) {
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
  } catch {
    return NextResponse.json({ error: 'Account deletion failed' }, { status: 500 });
  }
}
