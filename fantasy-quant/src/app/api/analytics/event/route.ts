import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';

export async function POST(request: Request) {
  const payload = await request.json().catch(() => ({}));
  const eventName = String(payload.eventName || 'page_view').slice(0, 120);
  const path = String(payload.path || '/').slice(0, 500);
  const properties = payload.properties && typeof payload.properties === 'object' ? payload.properties : {};

  let persisted = false;
  try {
    const supabase = getServiceSupabase();
    if (supabase) {
      const { error } = await supabase.from('analytics_events').insert({
        event_name: eventName,
        path,
        properties,
      });
      if (!error) persisted = true;
    }
  } catch {
    // Graceful non-blocking telemetry fallback
  }

  return NextResponse.json({
    accepted: true,
    persisted,
    event: eventName,
    receivedAt: new Date().toISOString(),
  });
}
