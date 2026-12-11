import { NextResponse } from 'next/server';
import { getFootballAnalyticsPayload } from '@/lib/quant/footballAnalyticsEngine';
import { buildHistoricalAnalyticsBundle } from '@/lib/quant/footballHistoricalEngine';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tab = searchParams.get('tab') || undefined;
  const team = searchParams.get('team') || undefined;
  const search = searchParams.get('search') || undefined;

  const payload = getFootballAnalyticsPayload({ tab, team, search });
  const historical = buildHistoricalAnalyticsBundle(payload);

  let advancedStatsRows = 0;
  let dataSource: 'live-supabase-enriched' | 'quant-benchmark-engine' = 'quant-benchmark-engine';

  try {
    const supabase = getServiceSupabase();
    if (supabase) {
      const { count, error } = await supabase
        .from('player_advanced_stats')
        .select('id', { count: 'exact', head: true });
      if (!error && typeof count === 'number' && count > 0) {
        advancedStatsRows = count;
        dataSource = 'live-supabase-enriched';
      }
    }
  } catch (err) {
    console.warn('Supabase player_advanced_stats check skipped:', err);
  }

  return NextResponse.json({
    status: 'success',
    dataSource,
    advancedStatsRows,
    ...payload,
    historical,
  });
}
