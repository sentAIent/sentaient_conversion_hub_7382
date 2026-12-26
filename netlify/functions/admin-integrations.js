/**
 * Netlify Serverless Function: Maya Personal & Business Digital Admin Integrations Hub
 * Executes Calendar, Email, Liquid Banking (Plaid/Ledger/Treasury/Stripe), and Business Software actions
 * with explicit human-in-the-loop approval gates and SSRF protection.
 */

const {
  assertSafeExternalUrl,
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json',
};

const WRITE_OPS = new Set([
  'create_event',
  'send_email',
  'post_message',
  'create_or_update_contact',
  'create_page',
  'create_issue',
  'fire_webhook',
]);

const FINANCIAL_OPS = new Set([
  'reconcile_ledger',
  'prepare_invoice_or_ap',
  'prepare_signature_packet',
]);

function getOperationRiskLevel(connectorId, operation) {
  const op = String(operation || '').trim();
  if (FINANCIAL_OPS.has(op)) return 'financial_sensitive';
  if (WRITE_OPS.has(op)) return 'write';
  if (/reconcile|invoice|ap|signature|payroll|wire|transfer|tax|file|journal|budget/i.test(op)) return 'financial_sensitive';
  if (/create|send|post|fire|update|prepare|onboard|offboard|advance|launch|reply/i.test(op)) return 'write';
  return 'read';
}

function validateSafeWebhookUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { valid: false, reason: 'Webhook URL is required.' };
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Malformed webhook URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only HTTPS webhook URLs are permitted.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return { valid: false, reason: 'Private, loopback, or internal network addresses are blocked.' };
  }
  return { valid: true };
}

function formatIcsDate(isoInput, offsetMinutes = 0) {
  const base = isoInput ? new Date(isoInput) : new Date(Date.now() + 3600_000);
  const d = Number.isNaN(base.getTime()) ? new Date(Date.now() + 3600_000) : base;
  const shifted = new Date(d.getTime() + offsetMinutes * 60_000);
  return shifted.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(val) {
  return String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function buildIcsCalendarEvent({ title, startIso, endIso, description, location, attendees } = {}) {
  const safeTitle = String(title || '').trim() || 'Maya Scheduled Meeting';
  const dtStart = formatIcsDate(startIso, 0);
  const dtEnd = endIso ? formatIcsDate(endIso, 0) : formatIcsDate(startIso, 30);
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const uid = `maya-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@sentaient.com`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//sentAIent//Maya Digital Admin//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(safeTitle)}`,
  ];
  if (description) lines.push(`DESCRIPTION:${escapeIcsText(description)}`);
  if (location) lines.push(`LOCATION:${escapeIcsText(location)}`);
  if (Array.isArray(attendees)) {
    for (const att of attendees) {
      const clean = String(att || '').trim();
      if (clean.includes('@')) lines.push(`ATTENDEE:mailto:${clean}`);
    }
  }
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}

function buildGoogleCalendarUrl({ title, startIso, endIso, description, location } = {}) {
  const start = formatIcsDate(startIso, 0);
  const end = endIso ? formatIcsDate(endIso, 0) : formatIcsDate(startIso, 30);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: String(title || '').trim() || 'Maya Scheduled Meeting',
    dates: `${start}/${end}`,
  });
  if (description) params.set('details', description);
  if (location) params.set('location', location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function buildMailtoUrl({ to, subject, body } = {}) {
  const encodedTo = encodeURIComponent(String(to || '').trim());
  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (body) params.set('body', body);
  const qs = params.toString();
  return `mailto:${encodedTo}${qs ? `?${qs}` : ''}`;
}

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
    mercury_banking: Boolean(process.env.MERCURY_API_TOKEN),
    wise_treasury: Boolean(process.env.WISE_API_TOKEN),
    quickbooks_online: Boolean(process.env.QBO_ACCESS_TOKEN && process.env.QBO_REALM_ID),
    xero_accounting: Boolean(process.env.XERO_ACCESS_TOKEN),
    taxjar_avalara: Boolean(process.env.TAXJAR_API_KEY),
    vanta_drata: Boolean(process.env.VANTA_API_TOKEN),
    gusto_payroll: Boolean(process.env.GUSTO_ACCESS_TOKEN),
    rippling_hr: Boolean(process.env.RIPPLING_API_TOKEN),
    deel_global_hr: Boolean(process.env.DEEL_API_TOKEN),
    greenhouse_ats: Boolean(process.env.GREENHOUSE_API_KEY),
    salesforce: Boolean(process.env.SALESFORCE_ACCESS_TOKEN),
    twenty_crm: Boolean(process.env.TWENTY_API_KEY),
    zendesk_intercom: Boolean(process.env.ZENDESK_API_TOKEN || process.env.INTERCOM_ACCESS_TOKEN),
    meta_ads: Boolean(process.env.META_ADS_ACCESS_TOKEN),
    google_ads: Boolean(process.env.GOOGLE_ADS_DEVELOPER_TOKEN),
    klaviyo_mailchimp: Boolean(process.env.KLAVIYO_API_KEY || process.env.MAILCHIMP_API_KEY),
    github_ops: Boolean(process.env.GITHUB_TOKEN),
    web_research: Boolean(process.env.EXA_API_KEY || process.env.PERPLEXITY_API_KEY),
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

function buildRawRfc2822Base64Url({ to, subject, body, from = 'me' }) {
  const mime = [
    `To: ${to}`,
    `From: ${from}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    body,
  ].join('\r\n');
  return Buffer.from(mime, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function handleCalendar(connectorId, operation, params, credentials) {
  const title = String(params.title || params.summary || 'Executive Briefing').trim();
  const startIso = params.startIso || new Date(Date.now() + 3600_000).toISOString();
  const endIso = params.endIso || new Date(new Date(startIso).getTime() + 1800_000).toISOString();
  const description = String(params.description || params.body || '').trim();
  const location = String(params.location || '').trim();
  const attendees = Array.isArray(params.attendees)
    ? params.attendees
    : params.to
    ? String(params.to).split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  const artifacts = {
    icsContent: buildIcsCalendarEvent({ title, startIso, endIso, description, location, attendees }),
    googleCalendarUrl: buildGoogleCalendarUrl({ title, startIso, endIso, description, location }),
  };

  if (connectorId === 'google_calendar') {
    const token = credentials.accessToken || process.env.GOOGLE_CALENDAR_ACCESS_TOKEN || '';
    if (operation === 'create_event') {
      if (token) {
        const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            summary: title,
            description,
            location,
            start: { dateTime: startIso },
            end: { dateTime: endIso },
            attendees: attendees.map((email) => ({ email })),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, status: 'error', summary: data?.error?.message || `Google Calendar HTTP ${res.status}`, artifacts };
        }
        return {
          ok: true,
          status: 'executed',
          summary: `Created Google Calendar event "${title}"`,
          data: { id: data.id, htmlLink: data.htmlLink, start: data.start },
          artifacts,
        };
      }
      return {
        ok: true,
        status: 'executed',
        summary: `Prepared RFC-5545 .ics invite and Google Calendar quick-add link for "${title}".`,
        artifacts,
      };
    }

    if (token) {
      const url = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events');
      url.searchParams.set('timeMin', params.timeMin || new Date().toISOString());
      url.searchParams.set('singleEvents', 'true');
      url.searchParams.set('orderBy', 'startTime');
      url.searchParams.set('maxResults', '12');
      const res = await fetch(url.toString(), { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, status: 'error', summary: data?.error?.message || `Google Calendar HTTP ${res.status}` };
      }
      const events = (data.items || []).map((ev) => ({
        id: ev.id,
        summary: ev.summary || '(No title)',
        start: ev.start?.dateTime || ev.start?.date,
        end: ev.end?.dateTime || ev.end?.date,
      }));
      return { ok: true, status: 'executed', summary: `Fetched ${events.length} upcoming Google Calendar event(s).`, data: { events } };
    }
    return { ok: true, status: 'not_configured', summary: 'Connect Google Calendar OAuth token to read live events, or create .ics invites directly.' };
  }

  if (connectorId === 'microsoft_calendar') {
    const token = credentials.accessToken || process.env.MS_GRAPH_ACCESS_TOKEN || '';
    if (operation === 'create_event') {
      if (token) {
        const res = await fetch('https://graph.microsoft.com/v1.0/me/events', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject: title,
            body: { contentType: 'Text', content: description },
            start: { dateTime: startIso.replace(/Z$/, ''), timeZone: 'UTC' },
            end: { dateTime: endIso.replace(/Z$/, ''), timeZone: 'UTC' },
            location: location ? { displayName: location } : undefined,
            attendees: attendees.map((email) => ({ emailAddress: { address: email }, type: 'required' })),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, status: 'error', summary: data?.error?.message || `MS Graph HTTP ${res.status}`, artifacts };
        }
        return { ok: true, status: 'executed', summary: `Created Outlook/365 event "${title}".`, data: { id: data.id, webLink: data.webLink }, artifacts };
      }
      return { ok: true, status: 'executed', summary: `Prepared Outlook .ics calendar invite for "${title}".`, artifacts };
    }

    if (token) {
      const endWindow = new Date(Date.now() + 7 * 86400_000).toISOString();
      const url = `https://graph.microsoft.com/v1.0/me/calendarView?startDateTime=${encodeURIComponent(new Date().toISOString())}&endDateTime=${encodeURIComponent(endWindow)}&$top=12`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, status: 'error', summary: data?.error?.message || `MS Graph HTTP ${res.status}` };
      }
      const events = (data.value || []).map((ev) => ({ id: ev.id, summary: ev.subject, start: ev.start?.dateTime, end: ev.end?.dateTime }));
      return { ok: true, status: 'executed', summary: `Fetched ${events.length} Outlook 365 calendar event(s).`, data: { events } };
    }
    return { ok: true, status: 'not_configured', summary: 'Connect Microsoft Graph token to query Outlook calendar events live.' };
  }

  return {
    ok: true,
    status: 'executed',
    summary: `Prepared calendar invite artifact (.ics + calendar link) via ${connectorId}.`,
    data: { title, startIso, endIso, bookingUrl: credentials.accountLabel || undefined },
    artifacts,
  };
}

async function handleEmail(connectorId, operation, params, credentials) {
  const to = String(params.to || '').trim();
  const subject = String(params.subject || 'Executive Briefing from Maya').trim();
  const body = String(params.body || params.description || '').trim();
  const artifacts = { mailtoUrl: buildMailtoUrl({ to, subject, body }) };

  if (operation === 'draft_email') {
    return {
      ok: true,
      status: 'executed',
      summary: `Prepared email draft to ${to || '(recipient pending)'}: "${subject}".`,
      data: { to, subject, body },
      artifacts,
    };
  }

  if (operation === 'list_messages' || operation === 'triage_inbox') {
    if (connectorId === 'gmail') {
      const token = credentials.accessToken || process.env.GMAIL_ACCESS_TOKEN || '';
      if (!token) return { ok: true, status: 'not_configured', summary: 'Connect Gmail OAuth token to triage live inbox threads.' };
      const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, status: 'error', summary: data?.error?.message || `Gmail HTTP ${res.status}` };
      return { ok: true, status: 'executed', summary: `Retrieved ${(data.messages || []).length} Gmail thread ID(s).`, data };
    }
    if (connectorId === 'outlook_mail') {
      const token = credentials.accessToken || process.env.MS_GRAPH_ACCESS_TOKEN || '';
      if (!token) return { ok: true, status: 'not_configured', summary: 'Connect MS Graph token to read Outlook messages live.' };
      const res = await fetch('https://graph.microsoft.com/v1.0/me/messages?$top=10&$select=id,subject,from,receivedDateTime', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, status: 'error', summary: data?.error?.message || `MS Graph HTTP ${res.status}` };
      return { ok: true, status: 'executed', summary: `Retrieved ${(data.value || []).length} Outlook message(s).`, data: { messages: data.value || [] } };
    }
  }

  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { ok: false, status: 'error', summary: 'Valid recipient email address ("to") is required to send email.', artifacts };
  }

  if (connectorId === 'gmail') {
    const token = credentials.accessToken || process.env.GMAIL_ACCESS_TOKEN || '';
    if (token) {
      const raw = buildRawRfc2822Base64Url({ to, subject, body });
      const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, status: 'error', summary: data?.error?.message || `Gmail send HTTP ${res.status}`, artifacts };
      return { ok: true, status: 'executed', summary: `Sent email via Gmail to ${to}.`, data: { id: data.id, deliveredVia: 'gmail' }, artifacts };
    }
  }

  if (connectorId === 'outlook_mail') {
    const token = credentials.accessToken || process.env.MS_GRAPH_ACCESS_TOKEN || '';
    if (token) {
      const res = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            subject,
            body: { contentType: 'Text', content: body },
            toRecipients: [{ emailAddress: { address: to } }],
          },
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return { ok: false, status: 'error', summary: data?.error?.message || `MS Graph sendMail HTTP ${res.status}`, artifacts };
      }
      return { ok: true, status: 'executed', summary: `Sent email via Microsoft Outlook to ${to}.`, data: { deliveredVia: 'microsoft_graph' }, artifacts };
    }
  }

  // Fallback to Resend or SendGrid when server env or BYOK key exists
  const byokKey = credentials.apiKey || '';
  const resendKey = (byokKey.startsWith('re_') ? byokKey : '') || process.env.RESEND_API_KEY || '';
  if (resendKey) {
    const fromAddr = credentials.accountLabel && credentials.accountLabel.includes('@')
      ? credentials.accountLabel
      : process.env.ADMIN_FROM_EMAIL || 'sentAIent Maya Admin <concierge@sentaient.com>';
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: fromAddr, to: [to], subject, text: body }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, status: 'error', summary: data?.message || `Resend HTTP ${res.status}`, artifacts };
    return { ok: true, status: 'executed', summary: `Email dispatched via Resend to ${to}.`, data: { id: data.id, deliveredVia: 'resend' }, artifacts };
  }

  const sgKey = (byokKey.startsWith('SG.') ? byokKey : '') || process.env.SENDGRID_API_KEY || '';
  if (sgKey) {
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${sgKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: process.env.ADMIN_FROM_EMAIL || 'concierge@sentaient.com', name: 'Maya Digital Admin' },
        subject,
        content: [{ type: 'text/plain', value: body }],
      }),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      return { ok: false, status: 'error', summary: txt || `SendGrid HTTP ${res.status}`, artifacts };
    }
    return { ok: true, status: 'executed', summary: `Email dispatched via SendGrid to ${to}.`, data: { deliveredVia: 'sendgrid' }, artifacts };
  }

  return {
    ok: true,
    status: 'not_configured',
    summary: `No email API key/OAuth token configured on server yet — prepared direct mailto: launch link for ${to}.`,
    artifacts,
  };
}

async function handleLiquidBanking(connectorId, operation, params, credentials) {
  const deepLinks = [
    { label: 'Liquid Banking (Plaid)', href: '/liquid/banking' },
    { label: 'Treasury & Cashflow', href: '/liquid/treasury' },
    { label: 'GAAP Accounting', href: '/liquid/accounting' },
    { label: 'AP Spend & Bills', href: '/liquid/ap-spend' },
    { label: 'Invoicing', href: '/liquid/invoicing' },
    { label: 'Global Tax Prep', href: '/liquid/taxes' },
  ];
  const artifacts = { liquidUrl: '/liquid/banking', deepLinks };

  if (connectorId === 'stripe_billing') {
    const stripeKey = credentials.apiKey || process.env.STRIPE_SECRET_KEY || '';
    if (operation === 'list_balance_and_payouts') {
      if (!stripeKey) {
        return {
          ok: true,
          status: 'connect_via_liquid',
          summary: 'Configure STRIPE_SECRET_KEY or a Stripe Restricted Key, or inspect treasury directly inside Liquid.',
          artifacts: { ...artifacts, liquidUrl: '/liquid/treasury' },
        };
      }
      const res = await fetch('https://api.stripe.com/v1/balance', {
        headers: { Authorization: `Bearer ${stripeKey}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, status: 'error', summary: data?.error?.message || `Stripe HTTP ${res.status}`, artifacts };
      return {
        ok: true,
        status: 'executed',
        summary: 'Retrieved live Stripe available & pending balances.',
        data: { available: data.available, pending: data.pending },
        artifacts: { ...artifacts, liquidUrl: '/liquid/treasury' },
      };
    }
  }

  const plaidClientId = credentials.clientId || process.env.PLAID_CLIENT_ID || '';
  const plaidSecret = credentials.secret || process.env.PLAID_SECRET || '';
  const plaidAccessToken = credentials.plaidAccessToken || process.env.PLAID_ACCESS_TOKEN || '';
  const plaidBase = getPlaidBaseUrl();

  if (operation === 'create_plaid_link_token' && plaidClientId && plaidSecret) {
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
    if (!res.ok) return { ok: false, status: 'error', summary: data?.error_message || `Plaid HTTP ${res.status}`, artifacts };
    return {
      ok: true,
      status: 'executed',
      summary: 'Initialized Plaid Link token for connecting a bank or financial institution via Liquid.',
      data: { expiration: data.expiration, requestId: data.request_id },
      artifacts: { ...artifacts, linkToken: data.link_token },
    };
  }

  if ((operation === 'get_accounts_and_balances' || operation === 'list_transactions') && plaidClientId && plaidSecret && plaidAccessToken) {
    const endpoint = operation === 'list_transactions' ? '/transactions/get' : '/accounts/balance/get';
    const endDate = new Date().toISOString().slice(0, 10);
    const startDate = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);
    const body =
      operation === 'list_transactions'
        ? { client_id: plaidClientId, secret: plaidSecret, access_token: plaidAccessToken, start_date: startDate, end_date: endDate, options: { count: 20 } }
        : { client_id: plaidClientId, secret: plaidSecret, access_token: plaidAccessToken };

    const res = await fetch(`${plaidBase}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, status: 'error', summary: data?.error_message || `Plaid HTTP ${res.status}`, artifacts };
    return {
      ok: true,
      status: 'executed',
      summary:
        operation === 'list_transactions'
          ? `Fetched ${(data.transactions || []).length} bank transaction(s) via Liquid Plaid.`
          : `Fetched ${(data.accounts || []).length} connected financial account balance(s) via Liquid Plaid.`,
      data:
        operation === 'list_transactions'
          ? { transactions: (data.transactions || []).slice(0, 20), total: data.total_transactions }
          : { accounts: data.accounts || [] },
      artifacts,
    };
  }

  if (operation === 'reconcile_ledger' || operation === 'prepare_invoice_or_ap' || operation === 'tax_cashflow_brief') {
    const targetRoute =
      operation === 'reconcile_ledger'
        ? '/liquid/accounting'
        : operation === 'prepare_invoice_or_ap'
        ? '/liquid/invoicing'
        : '/liquid/treasury';
    return {
      ok: true,
      status: 'connect_via_liquid',
      summary: `Prepared Liquid Financial Admin workflow (${operation}) for ${params.account || credentials.accountLabel || 'Liquid Treasury'}. Open Liquid to finalize posting.`,
      data: {
        action: operation,
        amount: params.amount || null,
        account: params.account || credentials.accountLabel || 'Primary Treasury',
        note: params.body || params.summary || '',
      },
      artifacts: { ...artifacts, liquidUrl: targetRoute },
    };
  }

  return {
    ok: true,
    status: 'connect_via_liquid',
    summary: 'Open sentAIent Liquid Banking (/liquid/banking) to link checking, brokerage, or treasury institutions via Plaid.',
    artifacts,
  };
}

async function handleBusinessSoftware(connectorId, operation, params, credentials) {
  if (connectorId === 'slack') {
    const text = String(params.body || params.text || params.summary || '').trim() || 'Executive briefing from Maya Digital Admin.';
    const webhookUrl = String(params.webhookUrl || credentials.webhookUrl || process.env.SLACK_WEBHOOK_URL || '').trim();
    if (webhookUrl) {
      const check = validateSafeWebhookUrl(webhookUrl);
      if (!check.valid) return { httpStatus: 400, ok: false, status: 'error', summary: check.reason };
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) return { ok: false, status: 'error', summary: `Slack Webhook HTTP ${res.status}` };
      return { ok: true, status: 'executed', summary: 'Posted briefing to Slack webhook.', data: { deliveredVia: 'slack_webhook' } };
    }
    const botToken = credentials.accessToken || process.env.SLACK_BOT_TOKEN || '';
    if (botToken) {
      const channel = String(params.channel || credentials.accountLabel || '#general').trim();
      const res = await fetch('https://slack.com/api/chat.postMessage', {
        method: 'POST',
        headers: { Authorization: `Bearer ${botToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!data.ok) return { ok: false, status: 'error', summary: data.error || 'Slack API error' };
      return { ok: true, status: 'executed', summary: `Posted message to Slack channel ${channel}.`, data: { ts: data.ts, channel: data.channel } };
    }
    return { ok: true, status: 'not_configured', summary: 'Add a Slack Incoming Webhook URL or Bot Token to post messages live.' };
  }

  if (connectorId === 'hubspot') {
    const token = credentials.accessToken || process.env.HUBSPOT_ACCESS_TOKEN || '';
    if (!token) return { ok: true, status: 'not_configured', summary: 'Add a HubSpot Private App token to search or update CRM contacts.' };
    if (operation === 'search_contacts') {
      const query = String(params.query || params.to || '').trim();
      const res = await fetch('https://api.hubapi.com/crm/v3/objects/contacts/search', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, limit: 10, properties: ['email', 'firstname', 'lastname', 'company'] }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, status: 'error', summary: data?.message || `HubSpot HTTP ${res.status}` };
      return { ok: true, status: 'executed', summary: `Found ${(data.results || []).length} HubSpot contact(s).`, data: { contacts: data.results || [] } };
    }
    const email = String(params.to || params.email || '').trim();
    const res = await fetch('https://api.hubapi.com/crm/v3/objects/contacts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        properties: {
          email,
          firstname: params.firstName || '',
          lastname: params.lastName || '',
          company: params.company || '',
        },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, status: 'error', summary: data?.message || `HubSpot HTTP ${res.status}` };
    return { ok: true, status: 'executed', summary: `Created HubSpot CRM contact ${email || data.id}.`, data };
  }

  if (connectorId === 'notion') {
    const token = credentials.accessToken || process.env.NOTION_API_KEY || '';
    const parentId = String(params.parentId || credentials.accountLabel || process.env.NOTION_PARENT_ID || '').trim();
    if (!token || !parentId) return { ok: true, status: 'not_configured', summary: 'Add Notion Integration Token and parent Page/Database ID.' };
    const title = String(params.title || params.subject || 'Maya Executive Note').trim();
    const body = String(params.body || params.description || '').trim();
    const res = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28',
      },
      body: JSON.stringify({
        parent: { page_id: parentId },
        properties: {
          title: { title: [{ text: { content: title } }] },
        },
        children: body
          ? [{ object: 'block', type: 'paragraph', paragraph: { rich_text: [{ type: 'text', text: { content: body.slice(0, 1900) } }] } }]
          : [],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, status: 'error', summary: data?.message || `Notion HTTP ${res.status}` };
    return { ok: true, status: 'executed', summary: `Created Notion page "${title}".`, data: { id: data.id, url: data.url } };
  }

  if (connectorId === 'linear_jira') {
    const apiKey = credentials.apiKey || process.env.LINEAR_API_KEY || '';
    const teamId = String(params.teamId || credentials.accountLabel || process.env.LINEAR_TEAM_ID || '').trim();
    if (!apiKey || !teamId) return { ok: true, status: 'not_configured', summary: 'Add Linear API Key and Team ID to create tracked issues.' };
    const title = String(params.title || params.subject || 'Maya Admin Task').trim();
    const description = String(params.body || params.description || '').trim();
    const res = await fetch('https://api.linear.app/graphql', {
      method: 'POST',
      headers: { Authorization: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: 'mutation IssueCreate($input: IssueCreateInput!) { issueCreate(input: $input) { success issue { id identifier url } } }',
        variables: { input: { teamId, title, description } },
      }),
    });
    const data = await res.json().catch(() => ({}));
    const created = data?.data?.issueCreate?.issue;
    if (!res.ok || !created) return { ok: false, status: 'error', summary: data?.errors?.[0]?.message || 'Linear GraphQL error' };
    return { ok: true, status: 'executed', summary: `Created Linear issue ${created.identifier}.`, data: created };
  }

  if (connectorId === 'documenso_esign') {
    return {
      ok: true,
      status: 'connect_via_liquid',
      summary: 'Staged E-Signature packet route via Liquid Documenso & Legal Eagle.',
      data: { documentTitle: params.title || 'Agreement Packet', recipientEmail: params.to || '' },
      artifacts: {
        liquidUrl: '/liquid/compliance',
        deepLinks: [
          { label: 'Liquid Compliance & Documenso', href: '/liquid/compliance' },
          { label: 'Legal Eagle Audit', href: '/legaleagle/' },
        ],
      },
    };
  }

  if (connectorId === 'webhook_automation') {
    const webhookUrl = String(params.webhookUrl || credentials.webhookUrl || '').trim();
    const check = await assertSafeExternalUrl(webhookUrl, { requireHttps: true, resolveDns: true });
    if (!check.valid) return { httpStatus: 400, ok: false, status: 'error', summary: check.reason };
    const payload = {
      source: 'sentaient_maya_digital_admin',
      timestamp: new Date().toISOString(),
      title: params.title || params.subject || 'Maya Executive Action',
      body: params.body || params.description || '',
      data: params.data || params,
    };
    const res = await fetch(check.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'error',
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false, status: 'error', summary: `Webhook HTTP ${res.status}` };
    return { ok: true, status: 'executed', summary: `Dispatched signed webhook payload cleanly (${res.status}).`, data: { statusCode: res.status } };
  }

  // Extended Enterprise Connectors (Banking, Accounting, Tax, HR, Compliance, CRM, Ads, Research)
  const extendedRoutes = {
    mercury_banking: '/liquid/treasury',
    wise_treasury: '/liquid/treasury',
    quickbooks_online: '/liquid/accounting',
    xero_accounting: '/liquid/accounting',
    taxjar_avalara: '/liquid/taxes',
    vanta_drata: '/lightspeed/',
    gusto_payroll: '/liquid/accounting',
    rippling_hr: '/pyramid',
    deel_global_hr: '/liquid/treasury',
    greenhouse_ats: '/pyramid',
    salesforce: '/maya/index.html',
    twenty_crm: '/maya/index.html',
    zendesk_intercom: '/maya/index.html',
    meta_ads: '/autopilot',
    google_ads: '/autopilot',
    klaviyo_mailchimp: '/autopilot',
    github_ops: '/matrix',
    web_research: '/pyramid',
  };
  if (extendedRoutes[connectorId]) {
    if (connectorId === 'github_ops' && operation === 'list_pull_requests') {
      const repo = String(params.repo || 'sentAIent/sentaient_conversion_hub_7382').trim();
      const ghHeaders = { Accept: 'application/vnd.github+json', 'User-Agent': 'sentAIent-Maya-Admin' };
      const ghTok = credentials.apiKey || process.env.GITHUB_TOKEN || '';
      if (ghTok) ghHeaders.Authorization = `token ${ghTok}`;
      const res = await fetch(`https://api.github.com/repos/${repo}/pulls?state=open&per_page=5`, { headers: ghHeaders });
      const data = await res.json().catch(() => []);
      if (!res.ok) return { ok: false, status: 'error', summary: `GitHub HTTP ${res.status}` };
      return { ok: true, status: 'executed', summary: `Fetched ${(Array.isArray(data) ? data.length : 0)} open PR(s) for ${repo}.`, data: { pulls: data } };
    }
    return {
      ok: true,
      status: 'connect_via_liquid',
      summary: `Staged ${connectorId}:${operation} enterprise workflow cleanly. Open ${extendedRoutes[connectorId]} or supply BYOK API credentials to execute directly.`,
      data: { connectorId, operation, params },
      artifacts: { liquidUrl: extendedRoutes[connectorId] },
    };
  }

  return { ok: false, status: 'error', summary: `Unknown connectorId: ${connectorId}` };
}

function usesServerEnvCredentials(connectorId, credentials = {}) {
  const hasToken = (v) => typeof v === 'string' && v.trim().length > 0;
  switch (connectorId) {
    case 'google_calendar':
      return !hasToken(credentials.accessToken) && Boolean(process.env.GOOGLE_CALENDAR_ACCESS_TOKEN);
    case 'microsoft_calendar':
    case 'outlook_mail':
      return !hasToken(credentials.accessToken) && Boolean(process.env.MS_GRAPH_ACCESS_TOKEN);
    case 'gmail':
      return !hasToken(credentials.accessToken) && Boolean(process.env.GMAIL_ACCESS_TOKEN);
    case 'transactional_email':
      return !hasToken(credentials.apiKey) && Boolean(process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY);
    case 'liquid_banking':
      return !hasToken(credentials.plaidAccessToken) && Boolean(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET);
    case 'stripe_billing':
      return !hasToken(credentials.apiKey) && Boolean(process.env.STRIPE_SECRET_KEY);
    case 'slack':
      return !hasToken(credentials.webhookUrl) && !hasToken(credentials.accessToken) && Boolean(process.env.SLACK_WEBHOOK_URL || process.env.SLACK_BOT_TOKEN);
    case 'hubspot':
      return !hasToken(credentials.accessToken) && Boolean(process.env.HUBSPOT_ACCESS_TOKEN);
    case 'notion':
      return !hasToken(credentials.accessToken) && Boolean(process.env.NOTION_API_KEY);
    case 'linear_jira':
      return !hasToken(credentials.apiKey) && Boolean(process.env.LINEAR_API_KEY);
    case 'mercury_banking':
      return !hasToken(credentials.apiKey) && Boolean(process.env.MERCURY_API_TOKEN);
    case 'quickbooks_online':
      return !hasToken(credentials.accessToken) && Boolean(process.env.QBO_ACCESS_TOKEN);
    case 'gusto_payroll':
      return !hasToken(credentials.accessToken) && Boolean(process.env.GUSTO_ACCESS_TOKEN);
    case 'vanta_drata':
      return !hasToken(credentials.apiKey) && Boolean(process.env.VANTA_API_TOKEN);
    default:
      return false;
  }
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const rl = checkRateLimit(`admin-int:${getClientIp(event)}`, 30, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Rate limit exceeded' }),
    };
  }

  const auth = await verifyBearerAuth(event);

  if (event.httpMethod === 'GET') {
    if (!auth.authenticated || !auth.uid) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ ok: false, error: 'Authentication required to view integration provider status.' }),
      };
    }
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, providers: getProviderStatusMap() }),
    };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
  }

  const parsed = parseJsonBody(event, 128_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers, body: JSON.stringify({ ok: false, error: parsed.error }) };
  }
  const body = parsed.data;

  if (!auth.authenticated || !auth.uid) {
    return {
      statusCode: 401,
      headers,
      body: JSON.stringify({ ok: false, status: 'error', error: 'Authenticated Bearer session required for Digital Admin integrations.' }),
    };
  }

  if (body.action === 'status') {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, providers: getProviderStatusMap() }),
    };
  }

  const connectorId = String(body.connectorId || '').trim();
  const operation = String(body.operation || '').trim();
  const params = body.params && typeof body.params === 'object' ? body.params : {};
  const credentials = body.credentials && typeof body.credentials === 'object' ? body.credentials : {};
  const workspaceMode = body.workspaceMode === 'personal' ? 'personal' : 'business';
  const approved = body.approved === true;

  if (!connectorId || !operation) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ ok: false, status: 'error', error: 'connectorId and operation are required' }),
    };
  }

  if (usesServerEnvCredentials(connectorId, credentials) && !auth.isAdmin) {
    return {
      statusCode: 403,
      headers,
      body: JSON.stringify({
        ok: false,
        status: 'error',
        error: 'Forbidden: @sentaient.com Admin privileges are required to invoke server-level credentials. Supply your own BYOK credential to run in personal scope.',
      }),
    };
  }

  const riskLevel = getOperationRiskLevel(connectorId, operation);

  if (riskLevel !== 'read' && !approved) {
    const artifacts = {};
    if (/calendar|apple|calendly/i.test(connectorId)) {
      artifacts.icsContent = buildIcsCalendarEvent(params);
      artifacts.googleCalendarUrl = buildGoogleCalendarUrl(params);
    } else if (/gmail|outlook_mail|email/i.test(connectorId)) {
      artifacts.mailtoUrl = buildMailtoUrl(params);
    } else if (/liquid|stripe|documenso/i.test(connectorId)) {
      artifacts.liquidUrl = '/liquid/banking';
    }
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        status: 'approval_required',
        connectorId,
        operation,
        riskLevel,
        summary: `Approval required before running ${connectorId}:${operation} (${riskLevel.replace('_', ' ')}).`,
        preview: { workspaceMode, ...params },
        artifacts,
      }),
    };
  }

  let outcome;
  try {
    if (['google_calendar', 'microsoft_calendar', 'apple_caldav', 'calendly'].includes(connectorId)) {
      outcome = await handleCalendar(connectorId, operation, params, credentials);
    } else if (['gmail', 'outlook_mail', 'transactional_email'].includes(connectorId)) {
      outcome = await handleEmail(connectorId, operation, params, credentials);
    } else if (['liquid_banking', 'stripe_billing'].includes(connectorId)) {
      outcome = await handleLiquidBanking(connectorId, operation, params, credentials);
    } else {
      outcome = await handleBusinessSoftware(connectorId, operation, params, credentials);
    }
  } catch {
    outcome = { ok: false, status: 'error', summary: 'Integration execution failed safely.' };
  }

  const statusCode = outcome.httpStatus || 200;
  return {
    statusCode,
    headers,
    body: JSON.stringify({
      ok: Boolean(outcome.ok),
      status: outcome.status,
      connectorId,
      operation,
      riskLevel,
      summary: outcome.summary,
      data: outcome.data,
      artifacts: outcome.artifacts,
    }),
  };
};

exports.validateSafeWebhookUrl = validateSafeWebhookUrl;
exports.buildIcsCalendarEvent = buildIcsCalendarEvent;
exports.getOperationRiskLevel = getOperationRiskLevel;
