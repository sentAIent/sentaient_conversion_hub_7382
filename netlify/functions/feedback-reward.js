/**
 * Netlify Serverless Function: Feedback Consumer Reward Issuance & Email Delivery
 * Issues a unique single-use coupon code for consumer-only apps when a user
 * submits feedback with an email address, optionally syncs 50%-off codes to
 * Stripe Promotion Codes, logs issuance to Supabase, and delivers via Resend/SendGrid.
 */

const crypto = require('crypto');
const https = require('https');
const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
} = require('./_security');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

const CONSUMER_REWARDS = Object.freeze({
  interstellar: Object.freeze({
    id: 'interstellar',
    appName: 'Interstellar',
    rewardType: 'credits',
    creditsAmount: 250,
    headline: '250 Free Credits for Interstellar',
    shortOffer: 'Free Credits',
    prefix: 'INT',
    redeemUrl: 'https://sentaient.com/interstellar-game/',
  }),
  elevate_credits: Object.freeze({
    id: 'elevate_credits',
    appName: 'Elevate',
    rewardType: 'credits',
    creditsAmount: 250,
    headline: '250 Free Credits for Elevate',
    shortOffer: 'Free Credits',
    prefix: 'ELV',
    redeemUrl: 'https://sentaient.com/pricing',
  }),
  elevate_backcountry: Object.freeze({
    id: 'elevate_backcountry',
    appName: 'Elevate Backcountry',
    rewardType: 'percent_off_1mo',
    percentOff: 50,
    headline: '50% Off 1 Month of Elevate Backcountry',
    shortOffer: '50% Off 1 Month',
    prefix: 'BCK',
    redeemUrl: 'https://sentaient.com/pricing',
  }),
  mindwave: Object.freeze({
    id: 'mindwave',
    appName: 'MindWave',
    rewardType: 'percent_off_1mo',
    percentOff: 50,
    headline: '50% Off 1 Month of MindWave',
    shortOffer: '50% Off 1 Month',
    prefix: 'MWV',
    redeemUrl: 'https://sentaient.com/mindwave',
  }),
  maya: Object.freeze({
    id: 'maya',
    appName: 'Maya',
    rewardType: 'percent_off_1mo',
    percentOff: 50,
    headline: '50% Off 1 Month of Maya',
    shortOffer: '50% Off 1 Month',
    prefix: 'MYA',
    redeemUrl: 'https://sentaient.com/maya/index.html',
  }),
  sphinx: Object.freeze({
    id: 'sphinx',
    appName: 'Sphinx',
    rewardType: 'percent_off_1mo',
    percentOff: 50,
    headline: '50% Off 1 Month of Sphinx',
    shortOffer: '50% Off 1 Month',
    prefix: 'SPX',
    redeemUrl: 'https://sentaient.com/sphinx/',
  }),
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FEEDBACK_COUPON_ID = 'SENTAIENT_FEEDBACK_50_ONCE';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function generateCouponCode(prefix) {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `SENT-${prefix}-${suffix}`;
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

async function syncStripePromotionCode({ reward, couponCode, cleanEmail, expiresAtUnix }) {
  const secretKey = process.env.STRIPE_SECRET_KEY || '';
  if (reward.rewardType !== 'percent_off_1mo' || !/^sk_(test|live)_/.test(secretKey)) {
    return false;
  }

  try {
    const Stripe = require('stripe');
    const stripe = Stripe(secretKey);

    try {
      await stripe.coupons.retrieve(FEEDBACK_COUPON_ID);
    } catch (retrieveErr) {
      await stripe.coupons.create({
        id: FEEDBACK_COUPON_ID,
        percent_off: 50,
        duration: 'once',
        name: 'sentAIent Feedback 50% Off 1 Month',
      });
    }

    await stripe.promotionCodes.create({
      coupon: FEEDBACK_COUPON_ID,
      code: couponCode,
      max_redemptions: 1,
      expires_at: expiresAtUnix,
      metadata: {
        reward_id: reward.id,
        app_name: reward.appName,
        recipient_email: cleanEmail,
        source: 'feedback_modal',
      },
    });
    return true;
  } catch (err) {
    console.warn('[FeedbackReward] Stripe promotion code sync failed:', err?.message || err);
    return false;
  }
}

async function logIssuanceToSupabase({ reward, cleanEmail, couponCode, stripeSynced, rating, worldName, expiresAt }) {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey || typeof fetch !== 'function') {
    return;
  }

  try {
    await fetch(`${supabaseUrl}/rest/v1/analytics_events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        event_type: 'feedback_reward_coupon',
        app_name: reward.appName,
        payload: {
          email: cleanEmail,
          rewardId: reward.id,
          rewardHeadline: reward.headline,
          rewardType: reward.rewardType,
          couponCode,
          stripeSynced,
          rating: rating || null,
          worldName: worldName || null,
          expiresAt,
        },
      }),
    });
  } catch (err) {
    console.warn('[FeedbackReward] Supabase audit log warning:', err?.message || err);
  }
}

function buildRewardEmail({ reward, couponCode, expiresAt }) {
  const expiryDisplay = new Date(expiresAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const redeemInstructions =
    reward.rewardType === 'percent_off_1mo'
      ? `Enter coupon code ${couponCode} at checkout on Stripe to take 50% off your first month of ${reward.appName}.`
      : `Open sentAIent Universal Passport and enter ${couponCode} in "Redeem Credit Coupon" to add ${reward.creditsAmount} Free Credits immediately (or reply to support@sentaient.com for assistance).`;

  const subject = `Your sentAIent Gift: ${reward.headline} (${couponCode})`;

  const text = [
    'Thank you for sharing feedback on sentAIent!',
    '',
    `Your selected gift: ${reward.headline}`,
    `Single-use coupon code: ${couponCode}`,
    `Valid through: ${expiryDisplay}`,
    '',
    `How to redeem: ${redeemInstructions}`,
    `Launch ${reward.appName}: ${reward.redeemUrl}`,
    '',
    'Questions? Reply to support@sentaient.com.',
    '— The sentAIent Team',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px;background-color:#020617;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:linear-gradient(180deg,#0f172a 0%,#020617 100%);border:1px solid #1e293b;border-radius:16px;padding:28px;">
    <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#22d3ee;font-weight:700;margin-bottom:8px;">sentAIent Consumer Rewards</div>
    <h1 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;color:#ffffff;">Thank you for your feedback!</h1>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#cbd5e1;">
      As promised, here is your single-use reward for <strong style="color:#ffffff;">${escapeHtml(reward.headline)}</strong>.
    </p>
    <div style="background:#020617;border:1px solid #22d3ee;border-radius:12px;padding:18px;text-align:center;margin-bottom:20px;">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.14em;color:#94a3b8;margin-bottom:6px;">Single-Use Coupon Code</div>
      <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:24px;font-weight:700;letter-spacing:0.1em;color:#22d3ee;">${escapeHtml(couponCode)}</div>
      <div style="font-size:12px;color:#94a3b8;margin-top:8px;">Valid through ${escapeHtml(expiryDisplay)}</div>
    </div>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#cbd5e1;">
      ${escapeHtml(redeemInstructions)}
    </p>
    <div style="text-align:center;margin-bottom:24px;">
      <a href="${escapeHtml(reward.redeemUrl)}" style="display:inline-block;padding:12px 24px;background:#22d3ee;color:#020617;font-weight:700;font-size:14px;text-decoration:none;border-radius:10px;">
        Open ${escapeHtml(reward.appName)} &rarr;
      </a>
    </div>
    <div style="border-top:1px solid #1e293b;padding-top:14px;font-size:12px;color:#64748b;">
      Questions or credit activation help? Reply directly to <a href="mailto:support@sentaient.com" style="color:#38bdf8;">support@sentaient.com</a>.
    </div>
  </div>
</body>
</html>`;

  return { subject, html, text };
}

async function dispatchRewardEmail({ cleanEmail, reward, couponCode, expiresAt }) {
  const { subject, html, text } = buildRewardEmail({ reward, couponCode, expiresAt });
  const fromEmail = process.env.FEEDBACK_FROM_EMAIL || 'sentAIent Rewards <rewards@sentaient.com>';
  const replyTo = 'support@sentaient.com';

  if (process.env.RESEND_API_KEY) {
    try {
      const res = await postJsonHttps(
        'api.resend.com',
        '/emails',
        { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
        {
          from: fromEmail,
          to: [cleanEmail],
          reply_to: replyTo,
          subject,
          html,
          text,
        }
      );
      if (res.statusCode >= 200 && res.statusCode < 300) {
        return { emailed: true, deliveredVia: 'Resend' };
      }
      console.warn('[FeedbackReward] Resend non-2xx response:', res.statusCode, res.body);
    } catch (err) {
      console.warn('[FeedbackReward] Resend delivery failed:', err?.message || err);
    }
  }

  if (process.env.SENDGRID_API_KEY) {
    try {
      const sgRes = await postJsonHttps(
        'api.sendgrid.com',
        '/v3/mail/send',
        { Authorization: `Bearer ${process.env.SENDGRID_API_KEY}` },
        {
          personalizations: [{ to: [{ email: cleanEmail }] }],
          from: { email: 'rewards@sentaient.com', name: 'sentAIent Rewards' },
          reply_to: { email: replyTo },
          subject,
          content: [
            { type: 'text/plain', value: text },
            { type: 'text/html', value: html },
          ],
        }
      );
      if (sgRes.statusCode >= 200 && sgRes.statusCode < 300) {
        return { emailed: true, deliveredVia: 'SendGrid' };
      }
      console.warn('[FeedbackReward] SendGrid non-2xx response:', sgRes.statusCode, sgRes.body);
    } catch (err) {
      console.warn('[FeedbackReward] SendGrid delivery failed:', err?.message || err);
    }
  }

  return { emailed: false, deliveredVia: 'on_screen_pending_email_provider' };
}

exports.CONSUMER_REWARDS = CONSUMER_REWARDS;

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

  const rl = checkRateLimit(`feedback-reward:${getClientIp(event)}`, 10, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Too many requests. Please wait a minute.' }),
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

  const cleanEmail = typeof body.email === 'string' ? body.email.trim() : '';
  if (!cleanEmail || cleanEmail.length > 254 || !EMAIL_REGEX.test(cleanEmail)) {
    return {
      statusCode: 400,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ok: false, error: 'Please provide a valid email address.' }),
    };
  }

  const rewardId = typeof body.rewardId === 'string' ? body.rewardId.trim() : '';
  if (!Object.prototype.hasOwnProperty.call(CONSUMER_REWARDS, rewardId)) {
    return {
      statusCode: 400,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ok: false, error: 'Please select an eligible consumer app reward.' }),
    };
  }

  const reward = CONSUMER_REWARDS[rewardId];
  const couponCode = generateCouponCode(reward.prefix);
  const expiresMs = Date.now() + THIRTY_DAYS_MS;
  const expiresAt = new Date(expiresMs).toISOString();
  const expiresAtUnix = Math.floor(expiresMs / 1000);

  const stripeSynced = await syncStripePromotionCode({
    reward,
    couponCode,
    cleanEmail,
    expiresAtUnix,
  });

  await logIssuanceToSupabase({
    reward,
    cleanEmail,
    couponCode,
    stripeSynced,
    rating: body.rating,
    worldName: body.worldName,
    expiresAt,
  });

  const delivery = await dispatchRewardEmail({
    cleanEmail,
    reward,
    couponCode,
    expiresAt,
  });

  return {
    statusCode: 200,
    headers: CORS_HEADERS,
    body: JSON.stringify({
      ok: true,
      emailed: delivery.emailed,
      deliveredVia: delivery.deliveredVia,
      couponCode,
      reward: {
        id: reward.id,
        appName: reward.appName,
        rewardType: reward.rewardType,
        headline: reward.headline,
        shortOffer: reward.shortOffer,
        redeemUrl: reward.redeemUrl,
      },
      stripeSynced,
      expiresAt,
    }),
  };
};
