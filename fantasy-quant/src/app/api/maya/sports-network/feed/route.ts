import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/security/adminAuth';
import { getQuantLedgerStore } from '@/lib/quant/quantLedgerStore';
import { getFootballAnalyticsPayload } from '@/lib/quant/footballAnalyticsEngine';
import {
  getScheduledMayaBroadcastFeed,
  refreshScheduledMayaBroadcastFeed,
} from '@/lib/maya/scheduledBroadcastFeedStore';

export const dynamic = 'force-dynamic';

const ALLOWED_ORIGINS = [
  'https://sentaient.com',
  'https://www.sentaient.com',
  'https://fantasyquant.com',
  'https://www.fantasyquant.com',
];

function buildCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin') || '';
  const allowOrigin =
    ALLOWED_ORIGINS.includes(origin) || /^http:\/\/localhost(:\d+)?$/i.test(origin)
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

export async function GET(request: Request) {
  const corsHeaders = buildCorsHeaders(request);
  const { searchParams } = new URL(request.url);
  const category = String(searchParams.get('category') || '').trim().toUpperCase();
  const format = String(searchParams.get('format') || '').trim().toUpperCase();
  const analyst = String(searchParams.get('analyst') || '').trim().toLowerCase();
  const summaryOnly = searchParams.get('summaryOnly') === '1';

  let feed = getScheduledMayaBroadcastFeed();
  if (!feed) {
    const generated = await refreshScheduledMayaBroadcastFeed({
      triggerMode: 'daily_delta_refresh',
      store: getQuantLedgerStore(),
      analytics: getFootballAnalyticsPayload(),
      persistToSupabase: false,
    });
    feed = generated.feed;
  }

  const filteredProductions = feed.scheduledProductions.filter((p) => {
    if (category && p.category.toUpperCase() !== category) return false;
    if (format && p.format.toUpperCase() !== format) return false;
    return true;
  });

  const filteredAvatars = analyst
    ? feed.avatarKnowledgePack.filter((a) => a.analystId.toLowerCase() === analyst)
    : feed.avatarKnowledgePack;

  if (summaryOnly) {
    return NextResponse.json(
      {
        ok: true,
        redactionTier: 'public_pro',
        feedId: feed.feedId,
        generatedAtIso: feed.generatedAtIso,
        triggerMode: feed.triggerMode,
        triggerCategory: feed.triggerCategory,
        season: feed.season,
        week: feed.week,
        displayWeekLabel: feed.displayWeekLabel,
        summaryLine: feed.summaryLine,
        scheduleMatrix: feed.scheduleMatrix,
        breakingInjuryAlerts: feed.breakingInjuryAlerts,
        avatarsCount: feed.avatarKnowledgePack.length,
        productionsCount: feed.scheduledProductions.length,
        episodeSummaries: filteredProductions.map((p) => ({
          productionId: p.productionId,
          category: p.category,
          categoryLabel: p.categoryLabel,
          format: p.format,
          title: p.title,
          subtitle: p.subtitle,
          generatedAtIso: p.generatedAtIso,
        })),
      },
      { headers: { ...corsHeaders, 'Cache-Control': 'public, max-age=60' } }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      redactionTier: 'public_pro',
      feedId: feed.feedId,
      generatedAtIso: feed.generatedAtIso,
      triggerMode: feed.triggerMode,
      triggerCategory: feed.triggerCategory,
      season: feed.season,
      week: feed.week,
      displayWeekLabel: feed.displayWeekLabel,
      summaryLine: feed.summaryLine,
      scheduleMatrix: feed.scheduleMatrix,
      breakingInjuryAlerts: feed.breakingInjuryAlerts,
      avatarKnowledgePack: filteredAvatars,
      scheduledProductions: filteredProductions,
    },
    { headers: { ...corsHeaders, 'Cache-Control': 'public, max-age=60' } }
  );
}

export async function POST(request: Request) {
  const corsHeaders = buildCorsHeaders(request);
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const body = (await request.json().catch(() => ({}))) as {
    triggerMode?: string;
    persistToSupabase?: boolean;
  };
  const triggerMode = String(body.triggerMode || 'daily_delta_refresh').trim();

  const result = await refreshScheduledMayaBroadcastFeed({
    triggerMode,
    store: getQuantLedgerStore(),
    analytics: getFootballAnalyticsPayload(),
    persistToSupabase: body.persistToSupabase !== false,
  });

  return NextResponse.json(
    {
      ok: true,
      refreshed: true,
      summary: result.summary,
      feed: result.feed,
    },
    { headers: corsHeaders }
  );
}
