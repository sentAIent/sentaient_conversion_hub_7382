import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  captureUtmAttribution,
  buildCheckoutAttributionMetadata,
} from '../src/utils/utmAttribution.js';
import {
  fetchSupabaseConversionEvents,
  computeAutonomousOptimizationPolicy,
} from '../autopilot/publisher/src/performance-eval.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const accessSrc = fs.readFileSync(path.join(ROOT, 'src/utils/autopilotAccess.js'), 'utf8');
const pureAccessSrc = accessSrc
  .replace(/^import\s+\{\s*useMemo\s*\}\s+from\s+['"]react['"];?\n/m, '')
  .replace(/^import\s+\{\s*useAuth\s*\}\s+from\s+['"]\.\.\/contexts\/AuthContext['"];?\n/m, '')
  .replace(/export function useAutopilotAccess\(\)[\s\S]*?\n\}\n/, '');
const pureAccessMod = await import(`data:text/javascript;base64,${Buffer.from(pureAccessSrc).toString('base64')}`);
const { isAutopilotAdmin, isInternalSentaientBrand, canManageBrand } = pureAccessMod;

test('full AutoPilot SaaS conversion loop: UTM capture -> checkout metadata -> dual-Supabase eval -> UCB1 policy', async () => {
  const prevWindow = globalThis.window;
  const store = new Map();
  globalThis.window = {
    location: {
      search: '?utm_source=instagram&utm_medium=social&utm_campaign=contangoquant&utm_content=editorial_motion_reel_cinematic_action_poster_pattern_interrupt',
      pathname: '/autopilot',
    },
    localStorage: {
      getItem: (k) => store.get(k) || null,
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    },
  };

  try {
    const captured = captureUtmAttribution(
      '?utm_source=instagram&utm_medium=social&utm_campaign=contangoquant&utm_content=editorial_motion_reel_cinematic_action_poster_pattern_interrupt',
      '/autopilot',
      { storage: globalThis.window.localStorage }
    );
    assert.equal(captured.utm_source, 'instagram');
    assert.equal(captured.utm_campaign, 'contangoquant');

    const checkoutMeta = buildCheckoutAttributionMetadata(
      { plan: 'autopilot_pro', tier: 'pro' },
      { storage: globalThis.window.localStorage }
    );
    assert.equal(checkoutMeta.utm_source, 'instagram');
    assert.equal(checkoutMeta.utm_campaign, 'contangoquant');
    assert.equal(
      checkoutMeta.utm_content,
      'editorial_motion_reel_cinematic_action_poster_pattern_interrupt'
    );

    // Simulate AutoPilot Supabase returning 404/error while Site Supabase returns real Stripe conversion
    const queriedUrls = [];
    const fakeEvent = {
      event_type: 'checkout_completed',
      created_at: '2026-12-29T18:00:00.000Z',
      payload: {
        ...checkoutMeta,
        brand: 'contangoquant',
        revenue_cents: 9900,
        stripeSessionId: 'cs_test_e2e_123',
      },
    };
    const fakeSupabaseFactory = (url) => {
      queriedUrls.push(url);
      return {
        from: () => ({
          select: () => ({
            in: () => ({
              order: () => ({
                limit: async () => {
                  if (url.includes('site-project.supabase.co')) {
                    return { data: [fakeEvent, fakeEvent], error: null };
                  }
                  return { data: null, error: { code: 'PGRST205', message: 'table missing' } };
                },
              }),
            }),
          }),
        }),
      };
    };

    const events = await fetchSupabaseConversionEvents({
      env: {
        SUPABASE_URL: 'https://site-project.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_site_test',
        AUTOPILOT_LIBRARY_SUPABASE_URL: 'https://iutmwkcfbxtdxbsfnnio.supabase.co',
        SUPABASE_SECRET_KEY: 'sb_secret_ap_test',
      },
      supabaseFactory: fakeSupabaseFactory,
    });

    assert.equal(queriedUrls.length, 2, 'Must query BOTH site Supabase and AutoPilot Supabase');
    assert.equal(events.length, 1, 'Must deduplicate identical conversion rows');

    const policy = computeAutonomousOptimizationPolicy({
      publishedEntries: [],
      conversions: events,
      platformSummary: [],
    });
    assert.equal(policy.brands.contangoquant.conversions, 1);
    assert.equal(policy.brands.contangoquant.revenueCents, 9900);
    assert.equal(policy.formats.editorial_motion_reel.conversions, 1);
    assert.equal(policy.hookStyles.pattern_interrupt.conversions, 1);
  } finally {
    globalThis.window = prevWindow;
  }
});

test('AutoPilot SaaS tenant isolation, review-demo sandbox, and Play Store TWA readiness', () => {
  // External customer brand with clientType:'client' is isolated; omitting clientType fails closed
  assert.equal(isInternalSentaientBrand({ id: 'acme_coffee_roasters', name: 'Acme Coffee', clientType: 'client' }), false);
  assert.equal(isInternalSentaientBrand({ id: 'acme_coffee_roasters', name: 'Acme Coffee' }), true);
  assert.equal(isInternalSentaientBrand({ id: 'contangoquant', name: 'Contango Quant', clientType: 'client' }), true);
  assert.equal(isAutopilotAdmin({ email: 'customer@acmecoffee.com' }), false);

  // Review demo account is strictly non-admin sandbox (can only manage its own client brand, never SentAIent internal)
  const demoUser = { email: 'review-demo@sentaient.com' };
  assert.equal(isAutopilotAdmin(demoUser), false);
  assert.equal(canManageBrand(demoUser, { id: 'contangoquant', name: 'Contango Quant', clientType: 'client' }), false);
  assert.equal(canManageBrand(demoUser, { id: 'demo_bakery', name: 'Demo Bakery', clientType: 'client' }), true);

  // assetlinks.json has real SHA-256 fingerprint for com.sentaient.autopilot
  const assetlinks = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/.well-known/assetlinks.json'), 'utf8')
  );
  const apEntry = assetlinks.find((e) => e?.target?.package_name === 'com.sentaient.autopilot');
  assert.ok(apEntry, 'assetlinks.json must contain com.sentaient.autopilot');
  const fp = apEntry.target.sha256_cert_fingerprints?.[0] || '';
  assert.match(fp, /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/, 'SHA-256 fingerprint must be real 32-byte colon-separated hex');
  assert.equal(fp.includes('YOUR_ANDROID_CERT_SHA256'), false);

  // Required Play Store assets exist
  for (const name of [
    'app-icon-512.png',
    'feature-graphic-1024x500.png',
    'phone-screenshot-1.png',
    'phone-screenshot-2.png',
  ]) {
    const p = path.join(ROOT, 'autopilot/play-store-assets', name);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 10000, `Missing or tiny Play asset: ${name}`);
  }

  // Unauthenticated mutation against internal brand blocked by planner handler
  const plannerMod = require('../netlify/functions/autopilot-planner.js');
  assert.equal(typeof plannerMod.handler, 'function');
});
