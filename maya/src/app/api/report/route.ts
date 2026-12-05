import { NextResponse } from 'next/server';

interface ReportPayload {
  messageId?: string;
  content: string;
  reason?: string;
  timestamp?: string;
  userId?: string;
}

export async function POST(req: Request) {
  try {
    const body: ReportPayload = await req.json();

    if (!body || !body.content) {
      return NextResponse.json({ error: 'Content is required for moderation review' }, { status: 400 });
    }

    // In production, record to Supabase or moderation queue
    console.warn('[Safety Moderation] Flagged AI response reported by user:', {
      messageId: body.messageId,
      reason: body.reason || 'inappropriate_or_offensive',
      timestamp: body.timestamp || new Date().toISOString(),
      excerpt: body.content.slice(0, 120),
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Response reported. Thank you for keeping Sentaient safe. Our safety team reviews all reports within 24 hours.',
        reportId: `rep_${Date.now()}`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Safety Moderation] Error processing report:', error);
    return NextResponse.json({ error: 'Internal server error processing safety report' }, { status: 500 });
  }
}
