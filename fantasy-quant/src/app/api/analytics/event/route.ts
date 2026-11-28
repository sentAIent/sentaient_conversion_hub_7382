import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const payload = await request.json().catch(() => ({}));
  return NextResponse.json({
    accepted: true,
    event: payload.eventName || 'page_view',
    receivedAt: new Date().toISOString(),
  });
}
