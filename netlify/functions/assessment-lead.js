/**
 * Netlify Serverless Function: Free AI Assessment Lead Capture & Report Email
 * Saves completed assessments to Supabase `assessment_leads` and optionally emails report summary.
 */

const crypto = require('crypto');
const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
} = require('./_security');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
  }

  const rl = checkRateLimit(`assessment-lead:${getClientIp(event)}`, 10, 300_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Too many requests. Please wait a minute.' }),
    };
  }

  const parsed = parseJsonBody(event, 128_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers, body: JSON.stringify({ ok: false, error: parsed.error }) };
  }

  const body = parsed.data || {};
  const cleanEmail = String(body.email || '').trim().toLowerCase();
  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    return { statusCode: 400, headers, body: JSON.stringify({ ok: false, error: 'Please enter a valid email address.' }) };
  }

  const cleanName = String(body.name || '').trim().slice(0, 120);
  const cleanCompany = String(body.company || '').trim().slice(0, 120);
  const overallScore = Math.max(0, Math.min(100, Math.round(Number(body.overallScore) || 0)));
  const readinessLevel = String(body.readinessLevel || '').slice(0, 80);
  const recommendedStack = String(body.recommendedStack || '').slice(0, 120);
  const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};
  const reportSummary = body.reportSummary && typeof body.reportSummary === 'object' ? body.reportSummary : {};

  const id = `asm_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
  const cfg = getSupabaseServiceConfig();
  let persisted = false;

  if (cfg.enabled) {
    const res = await fetch(`${cfg.url}/rest/v1/assessment_leads`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        id,
        email: cleanEmail,
        name: cleanName,
        company: cleanCompany,
        overall_score: overallScore,
        readiness_level: readinessLevel,
        answers,
        recommended_stack: recommendedStack,
        report_summary: reportSummary,
        emailed: false,
      }),
    }).catch(() => null);
    persisted = Boolean(res?.ok);
  }

  let emailed = false;
  if (process.env.RESEND_API_KEY) {
    const supportEmail = process.env.CONTACT_RECIPIENT_EMAIL || 'support@sentaient.com';
    const fromEmail = process.env.CONTACT_FROM_EMAIL || 'sentAIent <support@sentaient.com>';
    try {
      const mailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [cleanEmail],
          bcc: [supportEmail],
          reply_to: supportEmail,
          subject: `Your sentAIent AI Readiness Report (${overallScore}/100 — ${readinessLevel || 'Complete'})`,
          text: [
            `Hi ${cleanName || cleanEmail.split('@')[0]},`,
            '',
            `Thank you for completing the sentAIent AI Readiness Assessment.`,
            `Overall Readiness Score: ${overallScore}/100 (${readinessLevel || 'Assessed'})`,
            recommendedStack ? `Recommended Stack: ${recommendedStack}` : null,
            reportSummary?.projectedAnnualSavings
              ? `Estimated Annual Efficiency Opportunity: $${Number(reportSummary.projectedAnnualSavings).toLocaleString()}`
              : null,
            '',
            `View pricing & stacks: https://sentaient.com/pricing`,
            `Questions? Reply to ${supportEmail}.`,
            '— sentAIent Advisory Team',
          ]
            .filter(Boolean)
            .join('\n'),
        }),
      });
      emailed = mailRes.ok;
    } catch {
      emailed = false;
    }
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      ok: true,
      id,
      persisted,
      emailed,
    }),
  };
};
