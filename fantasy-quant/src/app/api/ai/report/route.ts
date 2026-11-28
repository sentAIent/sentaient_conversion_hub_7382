import { NextResponse } from 'next/server';

const globalForReports = globalThis as unknown as {
  __fqAiReports?: { id: string; timestamp: string; contentSnippet: string; reason: string; status: string }[];
};

if (!globalForReports.__fqAiReports) {
  globalForReports.__fqAiReports = [];
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const report = {
      id: `rep-${Date.now()}`,
      timestamp: new Date().toISOString(),
      contentSnippet: String(body.contentSnippet || '').slice(0, 300),
      reason: String(body.reason || 'Inaccurate or inappropriate AI output'),
      status: 'RECEIVED_FOR_MODERATION',
    };
    globalForReports.__fqAiReports!.unshift(report);
    return NextResponse.json({ success: true, report });
  } catch {
    return NextResponse.json({ error: 'Failed to submit AI moderation report' }, { status: 400 });
  }
}

export async function GET() {
  return NextResponse.json({ reports: globalForReports.__fqAiReports || [] });
}
