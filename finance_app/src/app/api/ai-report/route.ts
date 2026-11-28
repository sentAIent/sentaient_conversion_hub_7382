import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface AiReportPayload {
  messageId?: string;
  query: string;
  aiResponse: string;
  reason: 'INACCURATE_TAX_ADVICE' | 'HALLUCINATED_DATA' | 'HARMFUL_UNSAFE' | 'VIOLATES_PRIVACY' | 'OTHER';
  details?: string;
  userEmail?: string;
  timestamp: string;
}

export async function POST(req: NextRequest) {
  try {
    const payload: AiReportPayload = await req.json();

    if (!payload.aiResponse || !payload.reason) {
      return NextResponse.json({ error: 'Missing required report fields' }, { status: 400 });
    }

    const reportId = `airpt_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    
    // In production, log to audit table or alert moderation queue
    console.info(`[AI_MODERATION_REPORT] ID: ${reportId} | Reason: ${payload.reason} | Query: ${payload.query.substring(0, 100)}`);

    return NextResponse.json({
      success: true,
      reportId,
      message: 'Report submitted successfully. Our AI safety & compliance team will audit this output.',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to submit report' }, { status: 500 });
  }
}
