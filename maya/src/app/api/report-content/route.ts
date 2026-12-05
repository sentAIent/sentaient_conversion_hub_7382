import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messageId, reason, details, excerpt } = body || {};
    if (!messageId || !reason) {
      return NextResponse.json({ error: 'messageId and reason are required' }, { status: 400 });
    }
    return NextResponse.json({
      accepted: true,
      reportId: `rep_${Date.now()}`,
      messageId,
      reason,
      details: details || null,
      excerpt: typeof excerpt === 'string' ? excerpt.slice(0, 240) : null,
      receivedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: 'Invalid report payload' }, { status: 400 });
  }
}
