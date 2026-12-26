import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import {
  UTM_STORAGE_KEY,
  UTM_TTL_MS,
  captureUtmAttribution,
  getStoredUtmAttribution,
  buildCheckoutAttributionMetadata,
} from '../src/utils/utmAttribution.js';

const require = createRequire(import.meta.url);

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('utmAttribution captures, persists across sessions with 30-day TTL, and merges checkout metadata', () => {
  const ls = createMemoryStorage();
  const ss = createMemoryStorage();
  const t0 = Date.parse('2026-12-25T12:00:00Z');

  const captured = captureUtmAttribution(
    '?utm_source=instagram&utm_medium=social&utm_campaign=autopilot&utm_content=editorial_carousel_swiss_color_flood&brand=autopilot',
    '/autopilot',
    { nowMs: t0, localStorage: ls, sessionStorage: ss }
  );
  assert.equal(captured.utm_source, 'instagram');
  assert.equal(captured.utm_campaign, 'autopilot');
  assert.equal(captured.landingPath, '/autopilot');

  // Fresh sessionStorage simulates returning visitor next week (localStorage survives)
  const freshSs = createMemoryStorage();
  const restored = getStoredUtmAttribution({
    nowMs: t0 + 7 * 24 * 60 * 60 * 1000,
    localStorage: ls,
    sessionStorage: freshSs,
  });
  assert.equal(restored.utm_source, 'instagram');
  assert.equal(restored.utm_content, 'editorial_carousel_swiss_color_flood');

  const meta = buildCheckoutAttributionMetadata(
    { plan: 'autopilot_pro', utm_medium: 'override_medium' },
    { nowMs: t0 + 1000, localStorage: ls, sessionStorage: freshSs }
  );
  assert.equal(meta.utm_source, 'instagram');
  assert.equal(meta.utm_medium, 'override_medium');
  assert.equal(meta.plan, 'autopilot_pro');

  // Expired after > 30 days
  assert.ok(ls.getItem(UTM_STORAGE_KEY));
  const expired = getStoredUtmAttribution({
    nowMs: t0 + UTM_TTL_MS + 60_000,
    localStorage: ls,
    sessionStorage: freshSs,
  });
  assert.equal(expired.utm_source, undefined);
});

test('stripe-webhook resolves AutoPilot SaaS tiers and logs conversion events to analytics_events', async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevFetch = globalThis.fetch;

  process.env.SUPABASE_URL = 'https://unit-test-proj.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';

  const sent = [];
  globalThis.fetch = async (url, opts) => {
    sent.push({ url, method: opts?.method, body: opts?.body ? JSON.parse(opts.body) : null });
    return { ok: true, status: 201, text: async () => '' };
  };

  try {
    const webhook = require('../netlify/functions/stripe-webhook.js');
    assert.equal(webhook._test.resolveTierFromSession('autopilot_starter', {}), 'Autopilot Starter');
    assert.equal(webhook._test.resolveTierFromSession('autopilot_pro', {}), 'Autopilot Pro');
    assert.equal(webhook._test.resolveTierFromSession('autopilot_agency', {}), 'Autopilot Agency');

    const res = await webhook._test.logSupabaseConversionEvent({
      eventType: 'checkout_completed',
      productKey: 'autopilot_pro',
      amountCents: 14900,
      currency: 'usd',
      email: 'buyer@acme.io',
      sessionId: 'cs_test_123',
      metadata: {
        utm_source: 'facebook',
        utm_campaign: 'autopilot',
        utm_content: 'comparison_vs_card_pattern_interrupt',
        landingPath: '/autopilot/planner',
      },
    });
    assert.equal(res.ok, true);
    assert.equal(sent.length, 1);
    assert.match(sent[0].url, /\/rest\/v1\/analytics_events$/);
    assert.equal(sent[0].body.event_type, 'checkout_completed');
    assert.equal(sent[0].body.app_name, 'autopilot');
    assert.equal(sent[0].body.payload.amount_cents, 14900);
    assert.equal(sent[0].body.payload.utm_source, 'facebook');
    assert.equal(sent[0].body.payload.emailDomain, 'acme.io');
    assert.equal(sent[0].body.payload.stripeSessionId, 'cs_test_123');
  } finally {
    globalThis.fetch = prevFetch;
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

test('analytics-ingest accepts conversion event types including checkout_completed and pricing_cta_click', () => {
  const src = fs.readFileSync(path.resolve('netlify/functions/analytics-ingest.js'), 'utf-8');
  for (const evt of ['pricing_cta_click', 'checkout_completed', 'subscription_started', 'purchase', 'payment_succeeded']) {
    assert.ok(src.includes(`'${evt}'`), `Expected analytics-ingest.js eventTypes to include ${evt}`);
  }
});

test('autopilot-planner isolates all 15 SentAIent internal brands from client workspaces', () => {
  const planner = require('../netlify/functions/autopilot-planner.js');
  const { isInternalBrandId, INTERNAL_SENTAIENT_BRAND_SLUGS } = planner._test;
  assert.equal(INTERNAL_SENTAIENT_BRAND_SLUGS.size, 15);
  for (const slug of INTERNAL_SENTAIENT_BRAND_SLUGS) {
    assert.equal(isInternalBrandId(slug), true, `Expected ${slug} to be blocked`);
    assert.equal(isInternalBrandId(slug.toUpperCase()), true);
  }
  assert.equal(isInternalBrandId('Legal Eagle'), true);
  assert.equal(isInternalBrandId('Contango Quant'), true);
  assert.equal(isInternalBrandId('acme_dental'), false);
  assert.equal(isInternalBrandId('Northwind Bakery'), false);
});
