/**
 * Netlify Serverless Function: Daily Analytics Digest
 * Authenticated & admin-restricted report dispatcher for sentAIent.com.
 */

const https = require('https');
const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isAllowedDigestRecipient(recipient) {
  const clean = String(recipient || '').trim().toLowerCase();
  if (!EMAIL_REGEX.test(clean)) return false;
  if (clean.endsWith('@sentaient.com') || clean.endsWith('@sentaient.ai')) return true;
  const configuredDefault = (process.env.ANALYTICS_RECIPIENT || '').trim().toLowerCase();
  if (configuredDefault && clean === configuredDefault) return true;
  const extraAllowed = String(process.env.DIGEST_ALLOWED_RECIPIENTS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return extraAllowed.includes(clean);
}

function sendJsonHttps(hostname, path, headers, payload) {
  const serialized = JSON.stringify(payload);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname,
        port: 443,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(serialized),
          ...headers,
        },
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          resolve({ statusCode: res.statusCode || 0, body });
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(10_000, () => req.destroy(new Error('Upstream mail request timed out')));
    req.write(serialized);
    req.end();
  });
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ success: false, error: 'Method Not Allowed. Use POST.' }),
    };
  }

  const rl = checkRateLimit(`daily-digest:${getClientIp(event)}`, 5, 300_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ success: false, error: 'Too many digest requests. Try again later.' }),
    };
  }

  const auth = await verifyBearerAuth(event);
  if (!auth.authenticated || !auth.uid) {
    return {
      statusCode: 401,
      headers,
      body: JSON.stringify({ success: false, error: 'Admin Bearer authentication is required.' }),
    };
  }
  if (!auth.isAdmin) {
    return {
      statusCode: 403,
      headers,
      body: JSON.stringify({ success: false, error: 'Forbidden: @sentaient.com Admin role required.' }),
    };
  }

  const parsed = parseJsonBody(event, 256_000);
  if (!parsed.ok) {
    return {
      statusCode: parsed.statusCode,
      headers,
      body: JSON.stringify({ success: false, error: parsed.error }),
    };
  }

  try {
    const body = parsed.data;
    const recipient = String(
      body.recipient || process.env.ANALYTICS_RECIPIENT || 'bleonard@sentaient.com'
    ).trim();

    if (!isAllowedDigestRecipient(recipient)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Digest recipient must be an authorized @sentaient.com / @sentaient.ai address.',
        }),
      };
    }

    const subject = String(
      body.subject ||
        `sentAIent Daily Analytics Digest — ${new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}`
    ).slice(0, 180);
    const html = typeof body.html === 'string' && body.html.trim()
      ? body.html.slice(0, 200_000)
      : `<p>Daily Analytics Digest for ${recipient}</p>`;

    if (process.env.RESEND_API_KEY) {
      const res = await sendJsonHttps(
        'api.resend.com',
        '/emails',
        { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
        {
          from: process.env.ANALYTICS_FROM_EMAIL || 'sentAIent Telemetry <analytics@sentaient.com>',
          to: [recipient],
          subject,
          html,
        }
      );
      if (res.statusCode < 200 || res.statusCode >= 300) {
        return {
          statusCode: 502,
          headers,
          body: JSON.stringify({
            success: false,
            error: `Resend rejected digest delivery (HTTP ${res.statusCode}).`,
          }),
        };
      }
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          deliveredVia: 'Resend',
          recipient,
          deliveredAt: new Date().toISOString(),
        }),
      };
    }

    if (process.env.SENDGRID_API_KEY) {
      const sgRes = await sendJsonHttps(
        'api.sendgrid.com',
        '/v3/mail/send',
        { Authorization: `Bearer ${process.env.SENDGRID_API_KEY}` },
        {
          personalizations: [{ to: [{ email: recipient }] }],
          from: { email: 'analytics@sentaient.com', name: 'sentAIent Telemetry' },
          subject,
          content: [{ type: 'text/html', value: html }],
        }
      );
      if (sgRes.statusCode < 200 || sgRes.statusCode >= 300) {
        return {
          statusCode: 502,
          headers,
          body: JSON.stringify({
            success: false,
            error: `SendGrid rejected digest delivery (HTTP ${sgRes.statusCode}).`,
          }),
        };
      }
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          deliveredVia: 'SendGrid',
          recipient,
          deliveredAt: new Date().toISOString(),
        }),
      };
    }

    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({
        success: false,
        error: 'Email delivery provider is not configured (set RESEND_API_KEY or SENDGRID_API_KEY).',
      }),
    };
  } catch (err) {
    console.error('[Daily Analytics Digest Error]', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: 'Failed to dispatch analytics digest.' }),
    };
  }
};
