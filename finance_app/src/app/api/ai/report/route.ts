import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  return NextResponse.json({
    status: 'LOGGED_FOR_MODERATION',
    report_id: `RPT-${Date.now()}`,
    reason: body.reason || 'inaccurate_or_unsafe_ai_output',
    reported_at: new Date().toISOString(),
  });
}
