import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';

export type AdminAuthResult =
  | { ok: true; userId: string; method: 'bearer' | 'session' }
  | { ok: false; response: NextResponse };

function timingSafeMatch(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

function unauthorized(message = 'Unauthorized: admin access required'): AdminAuthResult {
  return {
    ok: false,
    response: NextResponse.json({ error: message }, { status: 401 }),
  };
}

function forbidden(message = 'Forbidden: admin privileges required'): AdminAuthResult {
  return {
    ok: false,
    response: NextResponse.json({ error: message }, { status: 403 }),
  };
}

/**
 * Enforces admin authentication for sensitive routes using either:
 * 1) A Bearer token matching ADMIN_API_SECRET or CRON_SECRET via timingSafeEqual, or
 * 2) An authenticated Supabase SSR session whose users row has is_admin === true or subscription_tier === 'admin'.
 */
export async function requireAdminSession(request: Request): Promise<AdminAuthResult> {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    const adminSecret = process.env.ADMIN_API_SECRET?.trim();
    const cronSecret = process.env.CRON_SECRET?.trim();

    if (token && adminSecret && timingSafeMatch(token, adminSecret)) {
      return { ok: true, userId: 'service-admin', method: 'bearer' };
    }
    if (token && cronSecret && timingSafeMatch(token, cronSecret)) {
      return { ok: true, userId: 'service-cron', method: 'bearer' };
    }
    return unauthorized('Unauthorized: invalid admin bearer token');
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !supabaseAnonKey) {
    return unauthorized();
  }

  try {
    const cookieStore = await cookies();
    const ssrClient = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignored inside Route Handlers where response cookies cannot be mutated
          }
        },
      },
    });

    const {
      data: { user },
      error: authError,
    } = await ssrClient.auth.getUser();

    if (authError || !user) {
      return unauthorized();
    }

    const adminEmailsRaw = process.env.ADMIN_EMAILS?.trim();
    if (adminEmailsRaw && user.email) {
      const allowedEmails = adminEmailsRaw
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean);
      if (allowedEmails.includes(user.email.toLowerCase())) {
        return { ok: true, userId: user.id, method: 'session' };
      }
    }

    const serviceSupabase = getServiceSupabase();
    if (!serviceSupabase) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Admin verification database unavailable' },
          { status: 503 }
        ),
      };
    }

    const { data: profile, error: profileError } = await serviceSupabase
      .from('users')
      .select('is_admin, subscription_tier')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return forbidden();
    }

    const isAdmin =
      profile.is_admin === true ||
      profile.subscription_tier === 'admin';

    if (!isAdmin) {
      return forbidden();
    }

    return { ok: true, userId: user.id, method: 'session' };
  } catch {
    return unauthorized();
  }
}

export async function isAdminRequest(request: Request): Promise<boolean> {
  try {
    const auth = await requireAdminSession(request);
    return auth.ok;
  } catch {
    return false;
  }
}
