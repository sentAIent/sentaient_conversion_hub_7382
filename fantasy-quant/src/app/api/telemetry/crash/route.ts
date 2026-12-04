import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const message = String(body.message || 'Crash telemetry logged').slice(0, 1000);
  const stack = body.stack ? String(body.stack).slice(0, 4000) : null;
  const componentStack = body.componentStack ? String(body.componentStack).slice(0, 4000) : null;
  const url = body.url ? String(body.url).slice(0, 500) : null;

  let persisted = false;
  try {
    const supabase = getServiceSupabase();
    if (supabase) {
      const { error } = await supabase.from('crash_reports').insert({
        message,
        stack,
        component_stack: componentStack,
        url,
      });
      if (!error) persisted = true;
    }
  } catch {
    // Graceful telemetry fallback
  }

  return NextResponse.json({
    recorded: true,
    persisted,
    timestamp: new Date().toISOString(),
    message,
  });
}
