/**
 * Maya Inbound Omni-Channel Forwarding API (#9)
 * Ingests forwarded emails, receipts, flight confirmations, contracts, or SMS notes,
 * classifies them, extracts amount/date/vendor hints, and returns suggested
 * Approvals & Commitments.
 */

const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
} = require('./_security');

const MAX_USERS = 1000;
const MAX_ITEMS = 40;
const inboundByUser = new Map();

function sanitizeUserId(raw) {
  return String(raw || 'local_default').trim().replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'local_default';
}

function classifyInbound({ channel = 'email', sender = '', subject = '', body = '' } = {}) {
  const combined = `${subject}\n${body}`.trim();
  const lower = combined.toLowerCase();
  const amountMatch = /\$\s?([0-9][0-9,]*(?:\.[0-9]{2})?)/.exec(combined);
  const dateMatch = /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:,\s*\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/i.exec(combined);
  const vendorMatch = /\bfrom\s+([A-Z][A-Za-z0-9\s&.-]{2,30})/.exec(combined);

  let category = 'action_item';
  let suggestedApproval = null;
  let suggestedCommitment = null;

  if (/\bflight\b|\bhotel\b|\bairline\b|\bboarding\b|\bconfirmation\b|\bairbnb\b|\breservation\b/.test(lower)) {
    category = 'travel';
    suggestedApproval = {
      appId: 'google_calendar',
      appName: 'Google Calendar',
      operation: 'create_event',
      riskLevel: 'write',
      title: `Add travel itinerary${dateMatch ? ` (${dateMatch[1]})` : ''}`,
      draftText: `Create calendar event from forwarded ${channel}: "${combined.slice(0, 180)}"`,
      source: 'inbound',
    };
  } else if (/\breceipt\b|\binvoice\b|\bcharged\b|\bpayment\b|\border\s+total\b|\btax\b/.test(lower) || amountMatch) {
    category = 'receipt';
    suggestedApproval = {
      appId: 'chase_bank',
      appName: 'Liquid / Banking',
      operation: 'reconcile_ledger',
      riskLevel: 'financial_sensitive',
      title: `Log ${amountMatch ? `$${amountMatch[1]}` : 'receipt'} expense${vendorMatch ? ` · ${vendorMatch[1].trim()}` : ''}`,
      draftText: `Categorize receipt (${amountMatch ? `$${amountMatch[1]}` : 'amount pending'}) from ${sender || vendorMatch?.[1]?.trim() || 'vendor'}.`,
      source: 'inbound',
    };
  } else if (/\bnda\b|\bmsa\b|\bcontract\b|\bagreement\b|\bsignature\b|\bdocusign\b/.test(lower)) {
    category = 'contract';
    suggestedApproval = {
      appId: 'notion',
      appName: 'Legal & Notion',
      operation: 'create_item',
      riskLevel: 'write',
      title: `File contract summary: ${subject || 'Agreement'}`,
      draftText: 'Save agreement obligations & dates for Legal Eagle review.',
      source: 'inbound',
    };
  } else if (/\bmeeting\b|\bcall\b|\bzoom\b|\binvite\b|\bcalendar\b|\bschedule\b/.test(lower)) {
    category = 'meeting';
    suggestedApproval = {
      appId: 'google_calendar',
      appName: 'Google Calendar',
      operation: 'create_event',
      riskLevel: 'write',
      title: `Schedule meeting${dateMatch ? ` (${dateMatch[1]})` : ''}`,
      draftText: `Create calendar invite from forwarded ${channel}: "${combined.slice(0, 160)}"`,
      source: 'inbound',
    };
  } else {
    suggestedCommitment = {
      text: (subject || body).slice(0, 140),
      personName: sender || '',
      dueHint: dateMatch ? dateMatch[1] : '',
      silo: 'work',
      source: 'inbound',
    };
  }

  return {
    category,
    extracted: {
      amount: amountMatch ? `$${amountMatch[1]}` : null,
      dateHint: dateMatch ? dateMatch[1] : null,
      vendor: vendorMatch ? vendorMatch[1].trim() : (sender || null),
    },
    summary: `Classified as ${category.replace('_', ' ')}${amountMatch ? ` · $${amountMatch[1]}` : ''}${dateMatch ? ` · ${dateMatch[1]}` : ''}.`,
    suggestedApproval,
    suggestedCommitment,
  };
}

async function persistInbound(userId, item) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return;
  try {
    await fetch(`${cfg.url}/rest/v1/maya_inbound`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ user_id: userId, payload: item, created_at: item.createdAt }),
    });
  } catch {}
}

function respond(statusCode, headers, body) {
  return { statusCode, headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };

  const rl = checkRateLimit(`maya-inbound:${getClientIp(event)}`, 60, 60 * 1000);
  if (!rl.allowed) return respond(429, headers, { ok: false, error: 'Rate limit exceeded.' });

  if (event.httpMethod === 'GET') {
    const userId = sanitizeUserId(event.queryStringParameters?.userId);
    return respond(200, headers, { ok: true, userId, items: inboundByUser.get(userId) || [] });
  }

  if (event.httpMethod !== 'POST') return respond(405, headers, { ok: false, error: 'Method not allowed.' });

  const parsed = parseJsonBody(event, 128 * 1024);
  if (!parsed || !parsed.ok) return respond(parsed?.statusCode || 400, headers, { ok: false, error: parsed?.error || 'Invalid JSON.' });
  const body = parsed.data;
  const userId = sanitizeUserId(body.userId);
  const textBody = String(body.body || '').trim();
  if (!textBody && !body.subject) {
    return respond(400, headers, { ok: false, error: 'body or subject is required.' });
  }

  const classified = classifyInbound(body);
  const item = {
    id: `inb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    channel: String(body.channel || 'email').slice(0, 24),
    sender: String(body.sender || 'Forwarded').slice(0, 80),
    subject: String(body.subject || '').slice(0, 120),
    body: textBody.slice(0, 800),
    category: classified.category,
    extracted: classified.extracted,
    summary: classified.summary,
    createdAt: new Date().toISOString(),
  };

  if (!inboundByUser.has(userId) && inboundByUser.size >= MAX_USERS) {
    const oldest = inboundByUser.keys().next().value;
    if (oldest !== undefined) inboundByUser.delete(oldest);
  }
  const next = [item, ...(inboundByUser.get(userId) || [])].slice(0, MAX_ITEMS);
  inboundByUser.set(userId, next);
  await persistInbound(userId, item);

  return respond(200, headers, {
    ok: true,
    item,
    suggestedApproval: classified.suggestedApproval,
    suggestedCommitment: classified.suggestedCommitment,
  });
};

exports._test = {
  classifyInbound,
  inboundByUser,
  reset() {
    inboundByUser.clear();
  },
};
