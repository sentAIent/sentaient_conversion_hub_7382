import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  return NextResponse.json({
    recorded: true,
    timestamp: new Date().toISOString(),
    message: body.message || 'Crash telemetry logged',
  });
}
