import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    return NextResponse.json({
      exportedAt: new Date().toISOString(),
      schemaVersion: '1.0',
      app: 'Maya / Sentaient',
      requestedBy: body?.userId || 'anonymous',
      note: 'Combine with client-side GDPR JSON export bundle from Settings -> Export My Data.',
    });
  } catch {
    return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  }
}
