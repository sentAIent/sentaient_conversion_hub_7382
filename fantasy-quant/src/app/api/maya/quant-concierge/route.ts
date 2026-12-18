import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import { getQuantLedgerStore } from '@/lib/quant/quantLedgerStore';
import { getFootballAnalyticsPayload } from '@/lib/quant/footballAnalyticsEngine';
import { buildHistoricalAnalyticsBundle } from '@/lib/quant/footballHistoricalEngine';
import {
  answerMayaQuantQuery,
  MAYA_QUANT_AVATARS,
  MayaAvatarId,
} from '@/lib/quant/mayaQuantBrain';
import { listAvailableMatchupPlayers } from '@/lib/quant/playerMatchupDossierEngine';

export const dynamic = 'force-dynamic';

type ResolvedMayaTier = 'basic' | 'premium' | 'admin';

const PREMIUM_SUBSCRIPTION_ALIASES = new Set([
  'pro',
  'max',
  'enterprise',
  'elite',
  'premium',
]);

function mapClientTier(raw?: string | null): ResolvedMayaTier {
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

async function resolveMayaAccessTier(
  request: Request,
  clientTierHint?: string | null
): Promise<{ tier: ResolvedMayaTier; authErrorResponse?: NextResponse }> {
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
  const { tier, authErrorResponse } = await resolveMayaAccessTier(
    request,
    searchParams.get('clientTier')
  );
  if (authErrorResponse) return authErrorResponse;

  const unlocked = tier === 'premium' || tier === 'admin';
  const week15Players = unlocked
    ? listAvailableMatchupPlayers(getQuantLedgerStore())
    : [];

  return NextResponse.json({
    ok: true,
    unlocked,
    accessTier: tier,
    avatars: MAYA_QUANT_AVATARS,
    week15Players,
  });
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  try {
    const body = (await request.json().catch(() => ({}))) as {
      prompt?: string;
      avatarId?: MayaAvatarId;
      councilMode?: boolean;
      clientTier?: string;
    };

    const { tier, authErrorResponse } = await resolveMayaAccessTier(request, body.clientTier);
    if (authErrorResponse) return authErrorResponse;

    if (tier === 'basic') {
      return NextResponse.json(
        {
          ok: false,
          upgradeRequired: true,
          error:
            'Maya Quant Concierge is exclusively available for Pro and Enterprise subscribers.',
        },
        { status: 403 }
      );
    }

    const prompt = String(body.prompt || '').trim();
    if (!prompt) {
      return NextResponse.json(
        { ok: false, error: 'Prompt is required for Maya Quant Concierge.' },
        { status: 400 }
      );
    }

    const store = getQuantLedgerStore();
    const footballPayload = getFootballAnalyticsPayload();
    const historicalBundle = buildHistoricalAnalyticsBundle(footballPayload);

    const response = answerMayaQuantQuery({
      prompt,
      avatarId: body.avatarId,
      councilMode: Boolean(body.councilMode),
      accessTier: tier,
      store,
      footballPayload,
      historicalBundle,
    });

    // Optional live LLM narrative polish while strictly preserving verified charts/tables/KPIs
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (geminiKey && geminiKey.length > 10 && !geminiKey.includes('placeholder')) {
      try {
        const genAI = new GoogleGenerativeAI(geminiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const sysPrompt = `You are ${response.avatar.name} (${response.avatar.title}), speaking inside FantasyQuant.
Summarize these verified metrics concisely in 2-3 punchy sentences for a sharp quant user without inventing any numbers outside what is provided${
          tier !== 'admin'
            ? ' and NEVER mention internal model versions (V1/V2/V3), Brier scores, or feature weights'
            : ''
        }:
User Question: ${prompt}
Verified Quantitative Summary: ${response.narrative}
KPIs: ${JSON.stringify(response.kpis)}`;

        const aiText = await Promise.race<string | null>([
          model.generateContent(sysPrompt).then((r) => r.response.text() || null),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 3200)),
        ]);

        if (aiText && aiText.trim().length > 24) {
          response.narrative = aiText.trim();
          response.voiceScript = aiText.trim();
        }
      } catch {
        // Silent graceful fallback to deterministic quant narrative
      }
    }

    return NextResponse.json({
      ok: true,
      accessTier: tier,
      response,
      telemetry: {
        latencyMs: Date.now() - startedAt,
        enginesQueried: response.citations,
      },
    });
  } catch (err) {
    console.error('Maya Quant Concierge error:', err);
    return NextResponse.json(
      { ok: false, error: 'Unable to complete Maya Quant query.' },
      { status: 500 }
    );
  }
}
