import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import { getQuantLedgerStore } from '@/lib/quant/quantLedgerStore';
import { getFootballAnalyticsPayload } from '@/lib/quant/footballAnalyticsEngine';
import { buildHistoricalAnalyticsBundle } from '@/lib/quant/footballHistoricalEngine';
import {
  buildPlayerMatchupDossier,
  listAvailableMatchupPlayers,
} from '@/lib/quant/playerMatchupDossierEngine';

export const dynamic = 'force-dynamic';

type ResolvedIntelTier = 'basic' | 'premium' | 'admin';

const PREMIUM_SUBSCRIPTION_ALIASES = new Set([
  'pro',
  'max',
  'enterprise',
  'elite',
  'premium',
]);

function mapClientTier(raw?: string | null): ResolvedIntelTier {
  const norm = String(raw || '').trim().toLowerCase();
  if (PREMIUM_SUBSCRIPTION_ALIASES.has(norm)) {
    return 'premium';
  }
  return 'basic';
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

async function resolveIntelAccessTier(
  request: Request,
  clientTierHint?: string | null
): Promise<{ tier: ResolvedIntelTier; authErrorResponse?: NextResponse }> {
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
        if (isEmailAdmin(user.email)) {
          return { tier: 'admin' };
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
              return { tier: 'admin' };
            }
            const sub = String(profile.subscription_tier || '').trim().toLowerCase();
            return { tier: PREMIUM_SUBSCRIPTION_ALIASES.has(sub) ? 'premium' : 'basic' };
          }
        }
      }
    } catch {
      // Safe fallback to clientTierHint check (never grants admin)
    }
  }

  return { tier: mapClientTier(clientTierHint) };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const clientTier = searchParams.get('clientTier');
  const playerParam = searchParams.get('player')?.trim() || '';

  const { tier, authErrorResponse } = await resolveIntelAccessTier(request, clientTier);
  if (authErrorResponse) return authErrorResponse;

  if (tier === 'basic') {
    return NextResponse.json(
      {
        ok: false,
        upgradeRequired: true,
        error:
          'Nth-Degree Player Matchup Intelligence is exclusively available for Admin, Premium (Pro), and Enterprise (Max) users.',
      },
      { status: 403 }
    );
  }

  const store = getQuantLedgerStore();
  const players = listAvailableMatchupPlayers(store);
  const footballPayload = getFootballAnalyticsPayload();
  const historicalBundle = buildHistoricalAnalyticsBundle(footballPayload);

  const targetQuery =
    playerParam || players[0]?.playerName || 'Christian McCaffrey';

  const dossier = buildPlayerMatchupDossier({
    playerQuery: targetQuery,
    accessTier: tier,
    store,
    footballPayload,
    historicalBundle,
  });

  return NextResponse.json({
    ok: true,
    accessTier: tier,
    players,
    dossier,
  });
}
