import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import { getQuantLedgerStore } from '@/lib/quant/quantLedgerStore';
import { getFootballAnalyticsPayload } from '@/lib/quant/footballAnalyticsEngine';
import {
  buildMayaSportsNetworkCatalog,
  produceMayaSportsBroadcast,
  type BanterHeatLevel,
  type BroadcastFormatId,
  type MayaSportsAnalystId,
} from '@/lib/maya/mayaSportsNetworkEngine';
import type {
  AnalysisTargetMode,
  ScoringFormatKey,
} from '@/lib/maya/onDemandTargetAnalyzer';

export const dynamic = 'force-dynamic';

const ALLOWED_CORS_ORIGINS = [
  'https://sentaient.com',
  'https://www.sentaient.com',
  'https://fantasyquant.com',
  'https://www.fantasyquant.com',
];

function buildCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin') || '';
  const allowOrigin =
    ALLOWED_CORS_ORIGINS.includes(origin) || /^http:\/\/localhost(:\d+)?$/i.test(origin)
      ? origin
      : 'https://sentaient.com';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
  };
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(request) });
}

type ResolvedTier = 'basic' | 'premium' | 'admin';

const PREMIUM_ALIASES = new Set(['pro', 'max', 'enterprise', 'elite', 'premium']);

function mapClientTier(raw?: string | null): ResolvedTier {
  const norm = String(raw || '').trim().toLowerCase();
  return PREMIUM_ALIASES.has(norm) ? 'premium' : 'basic';
}

function isEmailAdmin(email?: string): boolean {
  const raw = process.env.ADMIN_EMAILS?.trim();
  if (!raw || !email) return false;
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

async function resolveAccessTier(
  request: Request,
  clientTierHint?: string | null
): Promise<{ tier: ResolvedTier; authErrorResponse?: NextResponse }> {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const adminResult = await requireAdminSession(request);
    if (!adminResult.ok) {
      return { tier: 'basic', authErrorResponse: adminResult.response };
    }
    return { tier: 'admin' };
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
        if (isEmailAdmin(user.email)) return { tier: 'admin' };
        const serviceSupabase = getServiceSupabase();
        if (serviceSupabase) {
          const { data: profile } = await serviceSupabase
            .from('users')
            .select('is_admin, subscription_tier')
            .eq('id', user.id)
            .single();
          if (profile) {
            if (profile.is_admin === true || profile.subscription_tier === 'admin') {
              return { tier: 'admin' };
            }
            const sub = String(profile.subscription_tier || '').trim().toLowerCase();
            return { tier: PREMIUM_ALIASES.has(sub) ? 'premium' : 'basic' };
          }
        }
      }
    } catch {
      // Safe fallback to clientTierHint (never grants admin)
    }
  }

  return { tier: mapClientTier(clientTierHint) };
}

export async function GET(request: Request) {
  const corsHeaders = buildCorsHeaders(request);
  const { searchParams } = new URL(request.url);
  const { tier, authErrorResponse } = await resolveAccessTier(
    request,
    searchParams.get('clientTier')
  );
  if (authErrorResponse) return authErrorResponse;

  return NextResponse.json(
    {
      ok: true,
      unlocked: tier === 'premium' || tier === 'admin',
      accessTier: tier,
      catalog: buildMayaSportsNetworkCatalog(),
    },
    { headers: corsHeaders }
  );
}

export async function POST(request: Request) {
  const corsHeaders = buildCorsHeaders(request);
  try {
    const body = (await request.json().catch(() => ({}))) as {
      format?: BroadcastFormatId;
      topicPrompt?: string;
      analystIds?: MayaSportsAnalystId[];
      banterHeat?: BanterHeatLevel;
      sportFocus?: 'NFL' | 'NBA' | 'MULTI_SPORT';
      analysisMode?: AnalysisTargetMode;
      gameId?: string;
      playerNames?: string[];
      scoringFormat?: ScoringFormatKey;
      perspectives?: Record<string, boolean>;
      lockerRoomMode?: boolean;
      adultAgeVerified?: boolean;
      parentalLockEnabled?: boolean;
      clientTier?: string;
    };

    const { tier, authErrorResponse } = await resolveAccessTier(request, body.clientTier);
    if (authErrorResponse) return authErrorResponse;

    if (tier === 'basic') {
      return NextResponse.json(
        {
          ok: false,
          upgradeRequired: true,
          error:
            'Maya Sports Broadcast Network is available for Pro and Enterprise subscribers.',
        },
        { status: 403, headers: corsHeaders }
      );
    }

    const allowLockerRoom =
      body.lockerRoomMode === true &&
      body.adultAgeVerified === true &&
      body.parentalLockEnabled !== true;
    const format: BroadcastFormatId = body.format || 'STUDIO_PANEL';
    const production = produceMayaSportsBroadcast({
      format,
      topicPrompt: body.topicPrompt,
      analystIds: body.analystIds,
      banterHeat: body.banterHeat || 'SPICY_DEBATE',
      sportFocus: body.sportFocus || 'NFL',
      analysisMode: body.analysisMode,
      gameId: body.gameId,
      playerNames: Array.isArray(body.playerNames) ? body.playerNames : undefined,
      scoringFormat: body.scoringFormat,
      perspectives: body.perspectives,
      lockerRoomMode: allowLockerRoom,
      store: getQuantLedgerStore(),
      footballPayload: getFootballAnalyticsPayload(),
      isAdmin: tier === 'admin',
    });

    return NextResponse.json(
      {
        ok: true,
        accessTier: tier,
        lockerRoomMode: allowLockerRoom,
        contentRating: production.contentRating,
        production,
      },
      { headers: corsHeaders }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to produce broadcast',
      },
      { status: 500, headers: corsHeaders }
    );
  }
}
