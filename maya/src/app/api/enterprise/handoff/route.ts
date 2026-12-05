import { NextResponse } from 'next/server';
import {
  buildHumanHandoffPayload,
  createSupportTicket,
} from '@/lib/enterprise-agent';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const conversationId = String(body.conversationId || `conv_${Date.now()}`);
    const reason = String(body.reason || 'Customer requested human representative');
    const tenantId = String(body.tenantId || 'default');

    const handoff = buildHumanHandoffPayload({
      conversationId,
      reason,
      sentiment: body.sentiment,
      transcript: Array.isArray(body.transcript) ? body.transcript : [],
      leadScore: typeof body.leadScore === 'number' ? body.leadScore : undefined,
      tenantId,
    });

    const ticket = createSupportTicket({
      subject: `Human Handoff: ${reason.slice(0, 80)}`,
      description: handoff.summary,
      priority: body.sentiment === 'urgent' || body.sentiment === 'frustrated' ? 'high' : 'medium',
      tenantId,
    });

    const webhookUrl = process.env.ENTERPRISE_WEBHOOK_URL;
    let webhookDelivered = false;
    if (webhookUrl) {
      try {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ handoff, ticket }),
        });
        webhookDelivered = res.ok;
      } catch (err) {
        console.warn('[Enterprise Handoff] Webhook delivery failed:', err);
      }
    }

    return NextResponse.json({
      handoff,
      ticket,
      webhookDelivered,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to initiate human handoff' },
      { status: 500 }
    );
  }
}
