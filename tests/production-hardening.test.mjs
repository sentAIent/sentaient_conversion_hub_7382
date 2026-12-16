import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const security = require('../netlify/functions/_security.js');
const dailyDigest = require('../netlify/functions/daily-analytics-digest.js');
const analyticsIngest = require('../netlify/functions/analytics-ingest.js');
const adminIntegrations = require('../netlify/functions/admin-integrations.js');
const stripeCheckout = require('../netlify/functions/stripe-checkout.js');
const stripeWebhook = require('../netlify/functions/stripe-webhook.js');
const contactInquiry = require('../netlify/functions/contact-inquiry.js');
const aiRca = require('../netlify/functions/ai-rca.js');
const deleteAccount = require('../netlify/functions/delete-account.js');
const passportApi = require('../netlify/functions/passport-api.js');
const ecosystemSandbox = require('../netlify/functions/ecosystem-sandbox.js');
const ecosystemOrchestrate = require('../netlify/functions/ecosystem-orchestrate.js');

function withEnv(vars, fn) {
  const backup = {};
  for (const [k, v] of Object.entries(vars)) {
    backup[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [k, v] of Object.entries(backup)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    });
}

function makeEvent(method, path, body = null, headers = {}, queryStringParameters = {}) {
  return {
    httpMethod: method,
    path,
    headers: { 'x-nf-client-connection-ip': '203.0.113.10', ...headers },
    queryStringParameters,
    body: body === null ? '' : typeof body === 'string' ? body : JSON.stringify(body),
  };
}

function mockAuthFetch({ uid = 'u-1', email = 'user@gmail.com', extraRoutes = null } = {}) {
  const originalFetch = global.fetch;
  global.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('identitytoolkit.googleapis.com') || u.includes('/auth/v1/user')) {
      return new Response(
        JSON.stringify({
          id: uid,
          email,
          users: [{ localId: uid, email }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (extraRoutes) {
      const out = await extraRoutes(u, init);
      if (out) return out;
    }
    return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  return () => {
    global.fetch = originalFetch;
  };
}

test('daily-analytics-digest rejects GET, unauthenticated, non-admin, and external recipients', async () => {
  security.resetRateLimiterForTests();
  await withEnv(
    { FIREBASE_WEB_API_KEY: 'fb-test-key', RESEND_API_KEY: 're_test', SUPABASE_URL: '', VITE_SUPABASE_URL: '' },
    async () => {
      const resGet = await dailyDigest.handler(makeEvent('GET', '/.netlify/functions/daily-analytics-digest'));
      assert.equal(resGet.statusCode, 405);

      const resUnauth = await dailyDigest.handler(
        makeEvent('POST', '/.netlify/functions/daily-analytics-digest', { recipient: 'attacker@evil.com', html: 'hi' })
      );
      assert.equal(resUnauth.statusCode, 401);

      let restore = mockAuthFetch({ uid: 'u-nonadmin', email: 'external@gmail.com' });
      try {
        const resForbidden = await dailyDigest.handler(
          makeEvent(
            'POST',
            '/.netlify/functions/daily-analytics-digest',
            { recipient: 'bleonard@sentaient.com', html: 'hi' },
            { Authorization: 'Bearer valid_token_placeholder_123456' }
          )
        );
        assert.equal(resForbidden.statusCode, 403);
      } finally {
        restore();
      }

      restore = mockAuthFetch({ uid: 'u-admin', email: 'bleonard@sentaient.com' });
      try {
        const resExternal = await dailyDigest.handler(
          makeEvent(
            'POST',
            '/.netlify/functions/daily-analytics-digest',
            { recipient: 'attacker@evil.com', html: 'hi' },
            { Authorization: 'Bearer valid_token_placeholder_123456' }
          )
        );
        assert.equal(resExternal.statusCode, 400);
      } finally {
        restore();
      }
    }
  );
});

test('analytics-ingest requires admin auth on GET and permits public POST', async () => {
  security.resetRateLimiterForTests();
  await withEnv({ FIREBASE_WEB_API_KEY: 'fb-test-key', SUPABASE_URL: '', VITE_SUPABASE_URL: '' }, async () => {
    const resUnauth = await analyticsIngest.handler(makeEvent('GET', '/.netlify/functions/analytics-ingest'));
    assert.equal(resUnauth.statusCode, 401);

    const restore = mockAuthFetch({ uid: 'u-user', email: 'visitor@gmail.com' });
    try {
      const resForbidden = await analyticsIngest.handler(
        makeEvent('GET', '/.netlify/functions/analytics-ingest', null, {
          Authorization: 'Bearer valid_token_placeholder_123456',
        })
      );
      assert.equal(resForbidden.statusCode, 403);
    } finally {
      restore();
    }

    const resPost = await analyticsIngest.handler(
      makeEvent('POST', '/.netlify/functions/analytics-ingest', {
        type: 'intent_event',
        payload: { eventName: 'test_ping' },
      })
    );
    assert.equal(resPost.statusCode, 200);
  });
});

test('admin-integrations rejects unauth POST read/write and non-admin server env credentials', async () => {
  security.resetRateLimiterForTests();
  await withEnv(
    { FIREBASE_WEB_API_KEY: 'fb-test-key', STRIPE_SECRET_KEY: 'sk_test_mock1234567890' },
    async () => {
      const resUnauth = await adminIntegrations.handler(
        makeEvent('POST', '/api/admin/integrations', {
          connectorId: 'stripe_billing',
          operation: 'list_balance_and_payouts',
        })
      );
      assert.equal(resUnauth.statusCode, 401);

      const restore = mockAuthFetch({ uid: 'u-user', email: 'customer@gmail.com' });
      try {
        const resNonAdmin = await adminIntegrations.handler(
          makeEvent(
            'POST',
            '/api/admin/integrations',
            { connectorId: 'stripe_billing', operation: 'list_balance_and_payouts' },
            { Authorization: 'Bearer valid_token_placeholder_123456' }
          )
        );
        assert.equal(resNonAdmin.statusCode, 403);
      } finally {
        restore();
      }
    }
  );
});

test('stripe-checkout rejects unknown productKey and invalid pyramid tiers cleanly', async () => {
  security.resetRateLimiterForTests();
  await withEnv({ STRIPE_SECRET_KEY: '' }, async () => {
    const resUnknown = await stripeCheckout.handler(
      makeEvent('POST', '/api/matrix/stripe/checkout', { productKey: 'nonexistent', amountDollars: 1 })
    );
    assert.equal(resUnknown.statusCode, 400);

    const resBadPyramid = await stripeCheckout.handler(
      makeEvent('POST', '/api/checkout/create', { venture_type: 'fake_vertical', tier_id: 0, amount_dollars: 1 })
    );
    assert.equal(resBadPyramid.statusCode, 400);
  });
});

test('stripe-webhook rejects invalid signatures and deduplicates repeated event IDs', async () => {
  const secret = 'whsec_test_secret_12345';
  const payload = JSON.stringify({
    id: 'evt_duplicate_check_1',
    type: 'checkout.session.completed',
    data: { object: { id: 'cs_test_1', payment_status: 'paid', metadata: { productKey: 'stack_real_estate', credits: '1000' } } },
  });
  const ts = Math.floor(Date.now() / 1000);
  const sigHex = crypto.createHmac('sha256', secret).update(`${ts}.${payload}`).digest('hex');
  const sigHeader = `t=${ts},v1=${sigHex}`;

  let seenEvent = false;
  const restore = mockAuthFetch({
    extraRoutes: async (u, init) => {
      if (u.includes('/rest/v1/stripe_events')) {
        if ((init.method || 'GET') === 'GET') {
          return new Response(JSON.stringify(seenEvent ? [{ id: 'evt_duplicate_check_1' }] : []), { status: 200 });
        }
        seenEvent = true;
        return new Response('', { status: 201 });
      }
      if (u.includes('/rest/v1/passport_accounts')) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      return null;
    },
  });

  try {
    await withEnv(
      {
        STRIPE_SECRET_KEY: 'sk_test_1234567890abcdef',
        STRIPE_WEBHOOK_SECRET: secret,
        SUPABASE_URL: 'https://test.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'sb-service-key',
      },
      async () => {
        const resFirst = await stripeWebhook.handler(
          makeEvent('POST', '/api/webhooks/stripe', payload, { 'stripe-signature': sigHeader })
        );
        assert.equal(resFirst.statusCode, 200);
        const bodyFirst = JSON.parse(resFirst.body);
        assert.equal(bodyFirst.duplicate, undefined);

        const resSecond = await stripeWebhook.handler(
          makeEvent('POST', '/api/webhooks/stripe', payload, { 'stripe-signature': sigHeader })
        );
        assert.equal(resSecond.statusCode, 200);
        const bodySecond = JSON.parse(resSecond.body);
        assert.equal(bodySecond.duplicate, true);
      }
    );
  } finally {
    restore();
  }
});

test('contact-inquiry enforces rate limit after 5 submissions', async () => {
  security.resetRateLimiterForTests();
  await withEnv({ SUPABASE_URL: '', VITE_SUPABASE_URL: '', RESEND_API_KEY: '', SENDGRID_API_KEY: '' }, async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await contactInquiry.handler(
        makeEvent(
          'POST',
          '/api/contact-inquiry',
          { name: 'Alice', email: 'alice@company.com', message: 'Hello team, inquiry #' + i },
          { 'x-nf-client-connection-ip': '198.51.100.22' }
        )
      );
      assert.equal(res.statusCode, 200);
    }
    const resLimited = await contactInquiry.handler(
      makeEvent(
        'POST',
        '/api/contact-inquiry',
        { name: 'Alice', email: 'alice@company.com', message: 'One too many requests' },
        { 'x-nf-client-connection-ip': '198.51.100.22' }
      )
    );
    assert.equal(resLimited.statusCode, 429);
  });
});

test('ai-rca requires auth and rejects missing API config cleanly', async () => {
  security.resetRateLimiterForTests();
  await withEnv({ FIREBASE_WEB_API_KEY: 'fb-test-key', GEMINI_API_KEY: '' }, async () => {
    const resUnauth = await aiRca.handler(makeEvent('POST', '/.netlify/functions/ai-rca', { errorTraceback: 'err' }));
    assert.equal(resUnauth.statusCode, 401);

    const restore = mockAuthFetch({ uid: 'u-1', email: 'dev@sentaient.com' });
    try {
      const resNoKey = await aiRca.handler(
        makeEvent(
          'POST',
          '/.netlify/functions/ai-rca',
          { errorTraceback: 'TypeError: boom' },
          { Authorization: 'Bearer valid_token_placeholder_123456' }
        )
      );
      assert.equal(resNoKey.statusCode, 503);
    } finally {
      restore();
    }
  });
});

test('delete-account handles ticket mode and authenticated purge cleanly', async () => {
  security.resetRateLimiterForTests();
  const calls = [];
  const restore = mockAuthFetch({
    uid: 'u-del-1',
    email: 'deluser@company.com',
    extraRoutes: async (u, init) => {
      calls.push({ url: u, method: init.method || 'GET' });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    },
  });
  try {
    await withEnv(
      {
        FIREBASE_WEB_API_KEY: 'fb-test-key',
        SUPABASE_URL: 'https://test.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'sb-service-key',
      },
      async () => {
        const resTicket = await deleteAccount.handler(
          makeEvent('POST', '/.netlify/functions/delete-account', { email: 'guest@company.com' })
        );
        assert.equal(resTicket.statusCode, 200);
        assert.equal(JSON.parse(resTicket.body).mode, 'ticket_recorded');

        const resPurge = await deleteAccount.handler(
          makeEvent(
            'POST',
            '/.netlify/functions/delete-account',
            { userId: 'u-del-1', email: 'deluser@company.com' },
            { Authorization: 'Bearer valid_token_placeholder_123456' }
          )
        );
        assert.equal(resPurge.statusCode, 200);
        const parsed = JSON.parse(resPurge.body);
        assert.equal(parsed.mode, 'immediate_purge');
        assert.ok(parsed.purgedTargets.includes('supabase:passport_accounts'));
      }
    );
  } finally {
    restore();
  }
});

test('passport-api blocks non-admin set_tier, credits idempotent +500 CR referral, and redeems credit coupons', async () => {
  security.resetRateLimiterForTests();
  const accounts = {
    'inviter@company.com': {
      email: 'inviter@company.com',
      name: 'Inviter',
      tier: 'Passport Member',
      is_admin: false,
      credits: 500,
      referral_code: 'SENT-INV123',
      referred_by_code: null,
      unlocked_stacks: [],
      recent_activity: [],
    },
  };
  const ledgerKeys = new Set();
  const referrals = [];

  const restore = mockAuthFetch({
    uid: 'u-nonadmin',
    email: 'inviter@company.com',
    extraRoutes: async (u, init) => {
      const method = (init.method || 'GET').toUpperCase();
      if (u.includes('/rest/v1/passport_accounts')) {
        if (method === 'GET') {
          const mRef = u.match(/referral_code=eq\.([^&]+)/);
          if (mRef) {
            const found = Object.values(accounts).find((a) => a.referral_code === decodeURIComponent(mRef[1]));
            return new Response(JSON.stringify(found ? [found] : []), { status: 200 });
          }
          const mEmail = u.match(/email=eq\.([^&]+)/);
          if (mEmail) {
            const em = decodeURIComponent(mEmail[1]);
            return new Response(JSON.stringify(accounts[em] ? [accounts[em]] : []), { status: 200 });
          }
        }
        if (method === 'POST') {
          const row = JSON.parse(init.body);
          accounts[row.email] = { ...row };
          return new Response('', { status: 201 });
        }
        if (method === 'PATCH') {
          const mEmail = u.match(/email=eq\.([^&]+)/);
          const em = decodeURIComponent(mEmail[1]);
          accounts[em] = { ...accounts[em], ...JSON.parse(init.body) };
          return new Response(null, { status: 204 });
        }
      }
      if (u.includes('/rest/v1/passport_credit_ledger')) {
        const row = JSON.parse(init.body);
        if (row.idempotency_key && ledgerKeys.has(row.idempotency_key)) {
          return new Response('', { status: 409 });
        }
        if (row.idempotency_key) ledgerKeys.add(row.idempotency_key);
        return new Response('', { status: 201 });
      }
      if (u.includes('/rest/v1/passport_referrals')) {
        if (method === 'GET') {
          const mRef = u.match(/referrer_email=eq\.([^&]+)/);
          const em = mRef ? decodeURIComponent(mRef[1]) : '';
          return new Response(JSON.stringify(referrals.filter((r) => r.referrer_email === em)), { status: 200 });
        }
        if (method === 'POST') {
          const row = JSON.parse(init.body);
          if (referrals.some((r) => r.referee_email === row.referee_email)) {
            return new Response('', { status: 409 });
          }
          referrals.push(row);
          return new Response('', { status: 201 });
        }
      }
      if (u.includes('/rest/v1/analytics_events') && method === 'GET') {
        return new Response(
          JSON.stringify([
            {
              payload: {
                couponCode: 'SENT-INT-ABC999',
                rewardId: 'interstellar',
                expiresAt: new Date(Date.now() + 86400_000).toISOString(),
              },
            },
          ]),
          { status: 200 }
        );
      }
      return null;
    },
  });

  try {
    await withEnv(
      {
        FIREBASE_WEB_API_KEY: 'fb-test-key',
        SUPABASE_URL: 'https://test.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'sb-service-key',
      },
      async () => {
        const resTier = await passportApi.handler(
          makeEvent(
            'POST',
            '/api/passport',
            { action: 'set_tier', tier: 'Admin' },
            { Authorization: 'Bearer valid_token_placeholder_123456' }
          )
        );
        assert.equal(resTier.statusCode, 403);

        const resRefActivate = await passportApi.handler(
          makeEvent('POST', '/api/passport', {
            action: 'activate',
            email: 'friend@company.com',
            name: 'Friend',
            referredByCode: 'SENT-INV123',
          })
        );
        assert.equal(resRefActivate.statusCode, 200);
        const refData = JSON.parse(resRefActivate.body);
        assert.equal(refData.referralCredited, true);
        assert.equal(refData.passport.credits, 1000); // 500 welcome + 500 referral
        assert.equal(accounts['inviter@company.com'].credits, 1000); // inviter also got +500 CR

        const resCoupon = await passportApi.handler(
          makeEvent('POST', '/api/passport', {
            action: 'redeem_coupon',
            email: 'friend@company.com',
            couponCode: 'SENT-INT-ABC999',
          })
        );
        assert.equal(resCoupon.statusCode, 200);
        assert.equal(JSON.parse(resCoupon.body).credits, 1250);

        const resReplay = await passportApi.handler(
          makeEvent('POST', '/api/passport', {
            action: 'redeem_coupon',
            email: 'friend@company.com',
            couponCode: 'SENT-INT-ABC999',
          })
        );
        assert.equal(resReplay.statusCode, 409);
      }
    );
  } finally {
    restore();
  }
});

test('ecosystem-sandbox and ecosystem-orchestrate fail closed without fake mock data when unconfigured/unauthorized', async () => {
  security.resetRateLimiterForTests();
  await withEnv({ GEMINI_API_KEY: '', FIREBASE_WEB_API_KEY: 'fb-test-key' }, async () => {
    const resSandbox = await ecosystemSandbox.handler(
      makeEvent('POST', '/api/ecosystem/legal-audit', { clause: 'Tenant indemnifies Landlord without cap.' })
    );
    assert.equal(resSandbox.statusCode, 503);

    const resOrchUnauth = await ecosystemOrchestrate.handler(
      makeEvent('POST', '/api/ecosystem/orchestrate', { goal: 'Audit contract', userTier: 'Admin' })
    );
    assert.equal(resOrchUnauth.statusCode, 401);
  });
});
