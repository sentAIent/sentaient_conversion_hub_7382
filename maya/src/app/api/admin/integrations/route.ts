import { NextRequest, NextResponse } from 'next/server';
import {
  buildGoogleCalendarUrl,
  buildIcsCalendarEvent,
  buildMailtoUrl,
  getOperationRiskLevel,
  validateSafeWebhookUrl,
} from '@/lib/admin-integrations';

function getProviderStatusMap() {
  return {
    resend: Boolean(process.env.RESEND_API_KEY),
    sendgrid: Boolean(process.env.SENDGRID_API_KEY),
    plaid: Boolean(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    google_calendar: Boolean(process.env.GOOGLE_CALENDAR_ACCESS_TOKEN),
    gmail: Boolean(process.env.GMAIL_ACCESS_TOKEN),
    microsoft_graph: Boolean(process.env.MS_GRAPH_ACCESS_TOKEN),
    slack: Boolean(process.env.SLACK_WEBHOOK_URL || process.env.SLACK_BOT_TOKEN),
    hubspot: Boolean(process.env.HUBSPOT_ACCESS_TOKEN),
    notion: Boolean(process.env.NOTION_API_KEY),
    linear: Boolean(process.env.LINEAR_API_KEY),
    webhook: true,
    apple_caldav: true,
    calendly: true,
    documenso_esign: true,
  };
}

function getPlaidBaseUrl() {
  const env = String(process.env.PLAID_ENV || 'sandbox').toLowerCase();
  if (env === 'production') return 'https://production.plaid.com';
  if (env === 'development') return 'https://development.plaid.com';
  return 'https://sandbox.plaid.com';
}

export async function GET() {
  return NextResponse.json({ ok: true, providers: getProviderStatusMap() });
}

export async function POST(req: NextRequest) {
  let body: Record<string, any>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, status: 'error', error: 'Invalid JSON body' }, { status: 400 });
  }

  if (body?.action === 'status') {
    return NextResponse.json({ ok: true, providers: getProviderStatusMap() });
  }

  const connectorId = String(body?.connectorId || '').trim();
  const operation = String(body?.operation || '').trim();
  const params = body?.params && typeof body.params === 'object' ? body.params : {};
  const credentials = body?.credentials && typeof body.credentials === 'object' ? body.credentials : {};
  const workspaceMode = body?.workspaceMode === 'personal' ? 'personal' : 'business';
  const approved = body?.approved === true;

  if (!connectorId || !operation) {
    return NextResponse.json({ ok: false, status: 'error', error: 'connectorId and operation are required' }, { status: 400 });
  }

  const riskLevel = getOperationRiskLevel(connectorId, operation);

  if (riskLevel !== 'read' && !approved) {
    const artifacts: Record<string, any> = {};
    if (/calendar|apple|calendly/i.test(connectorId)) {
      artifacts.icsContent = buildIcsCalendarEvent(params);
      artifacts.googleCalendarUrl = buildGoogleCalendarUrl(params);
    } else if (/gmail|outlook_mail|email/i.test(connectorId)) {
      artifacts.mailtoUrl = buildMailtoUrl(params);
    } else if (/liquid|stripe|documenso/i.test(connectorId)) {
      artifacts.liquidUrl = '/liquid/banking';
    }
    return NextResponse.json({
      ok: true,
      status: 'approval_required',
      connectorId,
      operation,
      riskLevel,
      summary: `Approval required before running ${connectorId}:${operation} (${riskLevel.replace('_', ' ')}).`,
      preview: { workspaceMode, ...params },
      artifacts,
    });
  }

  if (connectorId === 'webhook_automation' || (connectorId === 'slack' && (params.webhookUrl || credentials.webhookUrl))) {
    const targetUrl = String(params.webhookUrl || credentials.webhookUrl || process.env.SLACK_WEBHOOK_URL || '').trim();
    if (targetUrl) {
      const check = validateSafeWebhookUrl(targetUrl);
      if (!check.valid) {
        return NextResponse.json({ ok: false, status: 'error', summary: check.reason }, { status: 400 });
      }
      const res = await fetch(targetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        redirect: 'error',
        body: JSON.stringify(
          connectorId === 'slack'
            ? { text: String(params.body || params.summary || 'Executive briefing from Maya') }
            : { source: 'sentaient_maya_digital_admin', timestamp: new Date().toISOString(), ...params }
        ),
      });
      if (!res.ok) {
        return NextResponse.json({ ok: false, status: 'error', summary: `Target webhook returned HTTP ${res.status}` });
      }
      return NextResponse.json({ ok: true, status: 'executed', connectorId, operation, riskLevel, summary: `Dispatched to ${connectorId} (${res.status}).` });
    }
  }

  if (connectorId === 'liquid_banking' || connectorId === 'stripe_billing') {
    const liquidUrl = connectorId === 'stripe_billing' ? '/liquid/treasury' : '/liquid/banking';
    const stripeKey = credentials.apiKey || process.env.STRIPE_SECRET_KEY || '';
    if (connectorId === 'stripe_billing' && operation === 'list_balance_and_payouts' && stripeKey) {
      const res = await fetch('https://api.stripe.com/v1/balance', {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        return NextResponse.json({
          ok: true,
          status: 'executed',
          connectorId,
          operation,
          riskLevel,
          summary: 'Retrieved live Stripe balance.',
          data,
          artifacts: { liquidUrl },
        });
      }
    }

    const plaidClientId = credentials.clientId || process.env.PLAID_CLIENT_ID || '';
    const plaidSecret = credentials.secret || process.env.PLAID_SECRET || '';
    const plaidAccessToken = credentials.plaidAccessToken || process.env.PLAID_ACCESS_TOKEN || '';
    if (connectorId === 'liquid_banking' && plaidClientId && plaidSecret) {
      const plaidBase = getPlaidBaseUrl();
      if (operation === 'create_plaid_link_token') {
        const res = await fetch(`${plaidBase}/link/token/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client_id: plaidClientId,
            secret: plaidSecret,
            client_name: 'sentAIent Liquid via Maya Admin',
            country_codes: ['US', 'CA'],
            language: 'en',
            user: { client_user_id: String(params.userId || 'maya_admin_user') },
            products: ['auth', 'transactions'],
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          return NextResponse.json({
            ok: true,
            status: 'executed',
            connectorId,
            operation,
            riskLevel,
            summary: 'Initialized Plaid Link token via Liquid Banking.',
            data,
            artifacts: { liquidUrl, linkToken: data.link_token },
          });
        }
      } else if (plaidAccessToken && (operation === 'get_accounts_and_balances' || operation === 'list_transactions')) {
        const ep = operation === 'list_transactions' ? '/transactions/get' : '/accounts/balance/get';
        const res = await fetch(`${plaidBase}${ep}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client_id: plaidClientId,
            secret: plaidSecret,
            access_token: plaidAccessToken,
            ...(operation === 'list_transactions'
              ? {
                  start_date: new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10),
                  end_date: new Date().toISOString().slice(0, 10),
                }
              : {}),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          return NextResponse.json({
            ok: true,
            status: 'executed',
            connectorId,
            operation,
            riskLevel,
            summary: `Synced ${connectorId} data via Liquid Plaid.`,
            data,
            artifacts: { liquidUrl },
          });
        }
      }
    }

    return NextResponse.json({
      ok: true,
      status: 'connect_via_liquid',
      connectorId,
      operation,
      riskLevel,
      summary: 'Connect banking institutions & finalize financial workflows inside sentAIent Liquid (/liquid/banking).',
      artifacts: { liquidUrl },
    });
  }

  if (['google_calendar', 'microsoft_calendar', 'apple_caldav', 'calendly'].includes(connectorId)) {
    const artifacts = {
      icsContent: buildIcsCalendarEvent(params),
      googleCalendarUrl: buildGoogleCalendarUrl(params),
    };
    return NextResponse.json({
      ok: true,
      status: 'executed',
      connectorId,
      operation,
      riskLevel,
      summary: `Prepared calendar event artifacts (.ics + Google Calendar link) via ${connectorId}.`,
      artifacts,
    });
  }

  if (['gmail', 'outlook_mail', 'transactional_email'].includes(connectorId)) {
    const artifacts = { mailtoUrl: buildMailtoUrl(params) };
    const resendKey = (String(credentials.apiKey || '').startsWith('re_') ? credentials.apiKey : '') || process.env.RESEND_API_KEY || '';
    if (operation === 'send_email' && resendKey && params.to) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.ADMIN_FROM_EMAIL || 'sentAIent Maya Admin <concierge@sentaient.com>',
          to: [String(params.to)],
          subject: String(params.subject || 'Executive Briefing from Maya'),
          text: String(params.body || ''),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        return NextResponse.json({
          ok: true,
          status: 'executed',
          connectorId,
          operation,
          riskLevel,
          summary: `Dispatched email via Resend to ${params.to}.`,
          data,
          artifacts,
        });
      }
    }
    return NextResponse.json({
      ok: true,
      status: operation === 'draft_email' ? 'executed' : 'not_configured',
      connectorId,
      operation,
      riskLevel,
      summary: operation === 'draft_email' ? 'Prepared email draft + mailto link.' : 'Add OAuth/Resend credentials on the server or use the mailto draft link.',
      artifacts,
    });
  }

  return NextResponse.json({
    ok: true,
    status: 'not_configured',
    connectorId,
    operation,
    riskLevel,
    summary: `Configure credentials for ${connectorId} to run ${operation} live.`,
  });
}
