/**
 * Netlify Serverless Function: Contact Inquiry Dispatch & Audit Log
 * Validates contact submissions, logs them to Supabase analytics_events when configured,
 * and delivers formatted HTML/plain-text notifications via Resend or SendGrid.
 */

const crypto = require('crypto');
const https = require('https');
const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
} = require('./_security');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateReferenceId() {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `INQ-${suffix}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function postJsonHttps(hostname, path, headers, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const req = https.request(
      {
        hostname,
        port: 443,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          resolve({ statusCode: res.statusCode || 0, body: raw });
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy(new Error('HTTPS request timed out'));
    });
    req.write(body);
    req.end();
  });
}

async function logInquiryToSupabase({ referenceId, name, email, company, topic, platform, message }) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || typeof fetch !== 'function') {
    return;
  }

  try {
    await fetch(`${cfg.url}/rest/v1/analytics_events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        event_type: 'contact_inquiry',
        app_name: platform || 'General',
        payload: {
          referenceId,
          name,
          email,
          company: company || null,
          topic,
          platform: platform || 'General',
          messagePreview: message.slice(0, 600),
        },
      }),
    });
  } catch (err) {
    console.warn('[ContactInquiry] Supabase log warning:', err?.message || err);
  }
}

function buildInquiryEmail({ referenceId, name, email, company, topic, platform, message }) {
  const subject = `[sentAIent Contact] ${topic} — ${name} (${referenceId})`;
  const text = [
    `Reference: ${referenceId}`,
    `Topic: ${topic}`,
    `Platform: ${platform || 'General'}`,
    `From: ${name} <${email}>`,
    company ? `Company: ${company}` : null,
    '',
    'Message:',
    message,
  ]
    .filter(Boolean)
    .join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px;background-color:#020617;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:580px;margin:0 auto;background:linear-gradient(180deg,#0f172a 0%,#020617 100%);border:1px solid #1e293b;border-radius:16px;padding:28px;">
    <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#60a9ff;font-weight:700;margin-bottom:8px;">sentAIent Ecosystem Inquiry • ${escapeHtml(referenceId)}</div>
    <h1 style="margin:0 0 14px 0;font-size:20px;color:#ffffff;">${escapeHtml(topic)}</h1>
    <div style="background:#020617;border:1px solid #1e293b;border-radius:12px;padding:16px;margin-bottom:18px;font-size:13px;line-height:1.7;">
      <div><strong style="color:#94a3b8;">From:</strong> <span style="color:#ffffff;">${escapeHtml(name)}</span> (${escapeHtml(email)})</div>
      ${company ? `<div><strong style="color:#94a3b8;">Organization:</strong> <span style="color:#ffffff;">${escapeHtml(company)}</span></div>` : ''}
      <div><strong style="color:#94a3b8;">Platform:</strong> <span style="color:#60a9ff;">${escapeHtml(platform || 'General')}</span></div>
    </div>
    <div style="background:#0b1326;border-left:3px solid #60a9ff;border-radius:8px;padding:16px;font-size:14px;line-height:1.6;color:#e2e8f0;white-space:pre-wrap;">${escapeHtml(message)}</div>
  </div>
</body>
</html>`;

  return { subject, html, text };
}

function buildUserReceiptEmail({ referenceId, name, topic, platform, message, supportEmail }) {
  const subject = `We received your message — sentAIent (${referenceId})`;
  const text = [
    `Hi ${name},`,
    '',
    `Thanks for reaching out to sentAIent. This is a confirmation of receipt for your inquiry.`,
    '',
    `Reference ID: ${referenceId}`,
    `Topic: ${topic}`,
    `Platform: ${platform || 'General'}`,
    '',
    'Your message:',
    message,
    '',
    `Our team reviews inquiries promptly (< 24h on business days). Need to add anything? Reply to this email or write ${supportEmail}.`,
    '',
    '— The sentAIent Team',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px;background-color:#020617;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:580px;margin:0 auto;background:linear-gradient(180deg,#0f172a 0%,#020617 100%);border:1px solid #1e293b;border-radius:16px;padding:28px;">
    <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#60a9ff;font-weight:700;margin-bottom:8px;">sentAIent Receipt Confirmation • ${escapeHtml(referenceId)}</div>
    <h1 style="margin:0 0 12px 0;font-size:20px;color:#ffffff;">We received your message, ${escapeHtml(name)}.</h1>
    <p style="margin:0 0 18px 0;font-size:13px;line-height:1.6;color:#cbd5e1;">
      Here is a copy of your inquiry for your records. You can reply directly to <a href="mailto:${escapeHtml(supportEmail)}" style="color:#60a9ff;">${escapeHtml(supportEmail)}</a> referencing <strong style="color:#ffffff;">${escapeHtml(referenceId)}</strong>.
    </p>
    <div style="background:#020617;border:1px solid #1e293b;border-radius:12px;padding:14px 16px;margin-bottom:16px;font-size:13px;line-height:1.7;">
      <div><strong style="color:#94a3b8;">Reference ID:</strong> <span style="color:#ffffff;font-family:monospace;">${escapeHtml(referenceId)}</span></div>
      <div><strong style="color:#94a3b8;">Topic:</strong> <span style="color:#ffffff;">${escapeHtml(topic)}</span></div>
      <div><strong style="color:#94a3b8;">Platform:</strong> <span style="color:#60a9ff;">${escapeHtml(platform || 'General')}</span></div>
    </div>
    <div style="background:#0b1326;border-left:3px solid #60a9ff;border-radius:8px;padding:14px 16px;font-size:13px;line-height:1.6;color:#e2e8f0;white-space:pre-wrap;">${escapeHtml(message)}</div>
  </div>
</body>
</html>`;

  return { subject, html, text };
}

async function sendViaProvider({ to, replyTo, fromEmail, fromName, subject, html, text }) {
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await postJsonHttps(
        'api.resend.com',
        '/emails',
        { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
        {
          from: fromEmail,
          to: [to],
          reply_to: replyTo,
          subject,
          html,
          text,
        }
      );
      if (res.statusCode >= 200 && res.statusCode < 300) {
        return { sent: true, provider: 'Resend', error: null };
      }
      const errMsg = `Resend HTTP ${res.statusCode}`;
      console.warn('[ContactInquiry] Resend non-2xx response:', res.statusCode, res.body);
      return { sent: false, provider: 'Resend', error: errMsg };
    } catch (err) {
      console.warn('[ContactInquiry] Resend delivery failed:', err?.message || err);
      return { sent: false, provider: 'Resend', error: err?.message || 'Resend delivery failed' };
    }
  }

  if (process.env.SENDGRID_API_KEY) {
    try {
      const sgRes = await postJsonHttps(
        'api.sendgrid.com',
        '/v3/mail/send',
        { Authorization: `Bearer ${process.env.SENDGRID_API_KEY}` },
        {
          personalizations: [{ to: [{ email: to }] }],
          from: { email: fromName.email, name: fromName.name },
          reply_to: { email: replyTo },
          subject,
          content: [
            { type: 'text/plain', value: text },
            { type: 'text/html', value: html },
          ],
        }
      );
      if (sgRes.statusCode >= 200 && sgRes.statusCode < 300) {
        return { sent: true, provider: 'SendGrid', error: null };
      }
      const errMsg = `SendGrid HTTP ${sgRes.statusCode}`;
      console.warn('[ContactInquiry] SendGrid non-2xx response:', sgRes.statusCode, sgRes.body);
      return { sent: false, provider: 'SendGrid', error: errMsg };
    } catch (err) {
      console.warn('[ContactInquiry] SendGrid delivery failed:', err?.message || err);
      return { sent: false, provider: 'SendGrid', error: err?.message || 'SendGrid delivery failed' };
    }
  }

  return { sent: false, provider: 'not_configured', error: null };
}

async function dispatchContactEmails({ referenceId, name, email, company, topic, platform, message }) {
  const supportEmail = process.env.CONTACT_RECIPIENT_EMAIL || 'support@sentaient.com';
  const fromEmail = process.env.CONTACT_FROM_EMAIL || 'sentAIent Support <support@sentaient.com>';
  const fromObj = { email: 'support@sentaient.com', name: 'sentAIent Support' };

  const teamMail = buildInquiryEmail({ referenceId, name, email, company, topic, platform, message });
  const receiptMail = buildUserReceiptEmail({ referenceId, name, topic, platform, message, supportEmail });

  const emailConfigured = Boolean(process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY);
  if (!emailConfigured) {
    return {
      emailConfigured: false,
      emailed: false,
      receiptEmailed: false,
      deliveredVia: 'not_configured',
      emailError: null,
    };
  }

  const [teamDelivery, receiptDelivery] = await Promise.all([
    sendViaProvider({
      to: supportEmail,
      replyTo: email,
      fromEmail,
      fromName: fromObj,
      subject: teamMail.subject,
      html: teamMail.html,
      text: teamMail.text,
    }),
    sendViaProvider({
      to: email,
      replyTo: supportEmail,
      fromEmail,
      fromName: fromObj,
      subject: receiptMail.subject,
      html: receiptMail.html,
      text: receiptMail.text,
    }),
  ]);

  return {
    emailConfigured: true,
    emailed: teamDelivery.sent,
    receiptEmailed: receiptDelivery.sent,
    deliveredVia: teamDelivery.sent ? teamDelivery.provider : 'failed',
    emailError: teamDelivery.error || receiptDelivery.error || null,
  };
}

exports.buildUserReceiptEmail = buildUserReceiptEmail;

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ ok: false, error: 'Method not allowed. Use POST.' }),
    };
  }

  const rl = checkRateLimit(`contact:${getClientIp(event)}`, 5, 300_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Too many contact requests. Please wait a few minutes before retrying.' }),
    };
  }

  const parsed = parseJsonBody(event, 32_768);
  if (!parsed.ok) {
    return {
      statusCode: parsed.statusCode,
      headers,
      body: JSON.stringify({ ok: false, error: parsed.error }),
    };
  }
  const body = parsed.data;

  const cleanName = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
  if (!cleanName) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ ok: false, error: 'Please enter your name.' }),
    };
  }

  const cleanEmail = typeof body.email === 'string' ? body.email.trim() : '';
  if (!cleanEmail || cleanEmail.length > 254 || !EMAIL_REGEX.test(cleanEmail)) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ ok: false, error: 'Please provide a valid email address.' }),
    };
  }

  const cleanTopic = typeof body.topic === 'string' && body.topic.trim()
    ? body.topic.trim().slice(0, 80)
    : 'Enterprise & Custom AI';
  const cleanPlatform = typeof body.platform === 'string' && body.platform.trim()
    ? body.platform.trim().slice(0, 80)
    : 'General';
  const cleanCompany = typeof body.company === 'string' ? body.company.trim().slice(0, 120) : '';
  const cleanMessage = typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : '';

  if (cleanMessage.length < 5) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ ok: false, error: 'Please include a message (at least 5 characters).' }),
    };
  }

  const referenceId = generateReferenceId();
  const receivedAt = new Date().toISOString();

  await logInquiryToSupabase({
    referenceId,
    name: cleanName,
    email: cleanEmail,
    company: cleanCompany,
    topic: cleanTopic,
    platform: cleanPlatform,
    message: cleanMessage,
  });

  const delivery = await dispatchContactEmails({
    referenceId,
    name: cleanName,
    email: cleanEmail,
    company: cleanCompany,
    topic: cleanTopic,
    platform: cleanPlatform,
    message: cleanMessage,
  });

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      ok: true,
      referenceId,
      emailed: delivery.emailed,
      receiptEmailed: delivery.receiptEmailed,
      deliveredVia: delivery.deliveredVia,
      emailConfigured: delivery.emailConfigured,
      emailError: delivery.emailError,
      receivedAt,
    }),
  };
};
