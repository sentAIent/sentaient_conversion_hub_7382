import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface AlertBotRule {
  id: string;
  name: string;
  channel: 'discord' | 'telegram' | 'sms';
  triggerType: 'INACTIVE_DOWNGRADE' | 'EV_THRESHOLD' | 'RLM_STEAM';
  thresholdPct?: number;
  webhookTarget: string;
  enabled: boolean;
  lastTriggeredAt: string | null;
}

const globalForBots = globalThis as unknown as {
  __fqAlertBots?: AlertBotRule[];
  __fqAlertHistory?: { id: string; time: string; channel: string; message: string; status: string }[];
};

if (!globalForBots.__fqAlertBots) {
  globalForBots.__fqAlertBots = [
    {
      id: 'bot-1',
      name: 'Sunday 11:30 AM Inactive Sniper',
      channel: 'discord',
      triggerType: 'INACTIVE_DOWNGRADE',
      webhookTarget: 'https://discord.com/api/webhooks/demo/inactives',
      enabled: true,
      lastTriggeredAt: '11:30:04 EST',
    },
    {
      id: 'bot-2',
      name: '+5.5% EV & RLM Steam Ping',
      channel: 'telegram',
      triggerType: 'EV_THRESHOLD',
      thresholdPct: 5.5,
      webhookTarget: '@quant_syndicate_alerts',
      enabled: true,
      lastTriggeredAt: '14:12:40 EST',
    },
  ];
}

if (!globalForBots.__fqAlertHistory) {
  globalForBots.__fqAlertHistory = [
    {
      id: 'hist-1',
      time: '14:12:40 EST',
      channel: 'telegram',
      message: 'George Pickens Over 72.5 Rec Yds steamed to -135 (+7.2% EV, RLM Active)',
      status: 'DELIVERED',
    },
  ];
}

export async function GET() {
  return NextResponse.json({
    rules: globalForBots.__fqAlertBots,
    history: globalForBots.__fqAlertHistory,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === 'create') {
      const rule: AlertBotRule = {
        id: `bot-${Date.now()}`,
        name: body.name || 'Custom Quant Alert',
        channel: body.channel || 'discord',
        triggerType: body.triggerType || 'EV_THRESHOLD',
        thresholdPct: Number(body.thresholdPct || 5.0),
        webhookTarget: body.webhookTarget || 'https://discord.com/api/webhooks/custom',
        enabled: true,
        lastTriggeredAt: null,
      };
      globalForBots.__fqAlertBots!.unshift(rule);
      return NextResponse.json({ success: true, rule, rules: globalForBots.__fqAlertBots });
    }

    if (action === 'toggle') {
      const target = globalForBots.__fqAlertBots!.find((r) => r.id === body.id);
      if (target) {
        target.enabled = !target.enabled;
      }
      return NextResponse.json({ success: true, rules: globalForBots.__fqAlertBots });
    }

    if (action === 'test_dispatch') {
      const target = globalForBots.__fqAlertBots!.find((r) => r.id === body.id);
      const time = new Date().toLocaleTimeString();
      const message = target
        ? `[TEST DISPATCH · ${target.triggerType}] George Pickens (DAL) Over 72.5 Rec Yds — Fair -135 (+7.2% EV)`
        : 'Test Quant Alert Dispatched';

      let deliveryStatus = 'DELIVERED (DRY-RUN)';

      // If user supplied a real non-demo Discord webhook URL, attempt real POST
      if (
        target?.channel === 'discord' &&
        target.webhookTarget.startsWith('https://discord.com/api/webhooks/') &&
        !target.webhookTarget.includes('/demo/')
      ) {
        try {
          const res = await fetch(target.webhookTarget, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: message }),
          });
          if (res.ok) deliveryStatus = 'DELIVERED (LIVE WEBHOOK)';
        } catch {
          deliveryStatus = 'WEBHOOK_UNREACHABLE (LOGGED)';
        }
      }

      if (target) target.lastTriggeredAt = time;
      globalForBots.__fqAlertHistory!.unshift({
        id: `hist-${Date.now()}`,
        time,
        channel: target?.channel || 'discord',
        message,
        status: deliveryStatus,
      });

      return NextResponse.json({
        success: true,
        rules: globalForBots.__fqAlertBots,
        history: globalForBots.__fqAlertHistory,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Failed to process alert bot action' }, { status: 400 });
  }
}
