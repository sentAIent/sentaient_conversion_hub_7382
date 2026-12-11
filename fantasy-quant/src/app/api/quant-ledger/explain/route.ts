import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import { getQuantLedgerStore } from '@/lib/quant/quantLedgerStore';
import {
  buildPredictionExplanation,
  ExplainAccessTier,
  PredictionTargetType,
} from '@/lib/quant/predictionExplainabilityEngine';

export const dynamic = 'force-dynamic';

const PREMIUM_SUBSCRIPTION_ALIASES = new Set([
  'pro',
  'max',
  'enterprise',
  'elite',
  'premium',
]);

const VALID_TARGET_TYPES = new Set<PredictionTargetType>([
  'GAME_SPREAD',
  'GAME_TOTAL',
  'GAME_MONEYLINE',
  'PLAYER_PROP',
  'FANTASY_PROJECTION',
]);

function mapClientTierToExplainTier(clientTierRaw: string | null): ExplainAccessTier {
  const normalized = (clientTierRaw || '').trim().toLowerCase();
  if (PREMIUM_SUBSCRIPTION_ALIASES.has(normalized)) {
    return 'premium';
  }
  return 'basic';
}

function isEmailInAdminList(email: string | undefined): boolean {
  const raw = process.env.ADMIN_EMAILS?.trim();
  if (!raw || !email) {
    return false;
  }
  const allowed = raw
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.toLowerCase());
}

async function resolveCallerAccess(
  request: Request,
  clientTierHint: string | null
): Promise<{
  isAdmin: boolean;
  serverTier: ExplainAccessTier;
  bearerErrorResponse?: NextResponse;
}> {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const adminResult = await requireAdminSession(request);
    if (!adminResult.ok) {
      return {
        isAdmin: false,
        serverTier: 'basic',
        bearerErrorResponse: adminResult.response,
      };
    }
    return { isAdmin: true, serverTier: 'admin' };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (supabaseUrl && supabaseAnonKey) {
    try {
      const cookieStore = await cookies();
      const ssrClient = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll() {
            // Read-only route handler
          },
        },
      });
      const {
        data: { user },
      } = await ssrClient.auth.getUser();

      if (user) {
        if (isEmailInAdminList(user.email)) {
          return { isAdmin: true, serverTier: 'admin' };
        }

        const serviceSupabase = getServiceSupabase();
        if (serviceSupabase) {
          const { data: profile } = await serviceSupabase
            .from('users')
            .select('is_admin, subscription_tier')
            .eq('id', user.id)
            .single();

          if (profile) {
            if (profile.is_admin === true || profile.subscription_tier === 'admin') {
              return { isAdmin: true, serverTier: 'admin' };
            }
            const subTier = String(profile.subscription_tier || '').trim().toLowerCase();
            if (PREMIUM_SUBSCRIPTION_ALIASES.has(subTier)) {
              return { isAdmin: false, serverTier: 'premium' };
            }
            return { isAdmin: false, serverTier: 'basic' };
          }
        }
      }
    } catch {
      // Fall back to safe unprivileged tier below if Supabase session check fails
    }
  }

  // Fallback for local / client context: NEVER permits admin escalation
  return {
    isAdmin: false,
    serverTier: mapClientTierToExplainTier(clientTierHint),
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const targetId = searchParams.get('targetId')?.trim();
  const rawType = searchParams.get('targetType')?.trim() as PredictionTargetType | undefined;
  const previewTierRaw = searchParams.get('previewTier')?.trim().toLowerCase();
  const clientTierHint = searchParams.get('clientTier');

  if (!targetId) {
    return NextResponse.json(
      { error: 'Missing required targetId query parameter' },
      { status: 400 }
    );
  }

  const targetType =
    rawType && VALID_TARGET_TYPES.has(rawType) ? rawType : undefined;

  const access = await resolveCallerAccess(request, clientTierHint);
  if (access.bearerErrorResponse) {
    return access.bearerErrorResponse;
  }

  let resolvedAccessTier: ExplainAccessTier = access.serverTier;

  if (previewTierRaw) {
    if (previewTierRaw === 'admin') {
      if (!access.isAdmin) {
        return NextResponse.json(
          { error: 'Forbidden: admin privileges required for nth-degree model autopsy' },
          { status: 403 }
        );
      }
      resolvedAccessTier = 'admin';
    } else if (previewTierRaw === 'premium') {
      if (!access.isAdmin && access.serverTier === 'basic') {
        return NextResponse.json(
          { error: 'Forbidden: Pro/Enterprise subscription required for detailed thesis' },
          { status: 403 }
        );
      }
      resolvedAccessTier = 'premium';
    } else if (previewTierRaw === 'basic') {
      resolvedAccessTier = 'basic';
    }
  }

  const store = await getQuantLedgerStore();
  const explanation = buildPredictionExplanation(
    targetId,
    targetType,
    store,
    resolvedAccessTier
  );

  if (!explanation) {
    return NextResponse.json(
      { error: `Prediction target "${targetId}" not found in Week 14 quant ledger` },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    isAdminCaller: access.isAdmin,
    serverTier: access.serverTier,
    explanation,
  });
}
