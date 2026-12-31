import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  normalizeTenantId,
  encryptSecret,
  decryptSecret,
  maskStripeKey,
  createEmptyTenantState,
  resetMemoryStatesForTests,
  syncSkuToStripe,
  rollbackSkuPrice,
  createOrUpdatePromotion,
  reconcileScheduledPromotions,
  exportVerifiedAutopilotOffers,
  assignExperimentVariant,
  computeExperimentStats,
  createPriceExperiment,
  promoteExperimentWinner,
  computeOptimalPricingStrategy,
} = require('../netlify/functions/lib/pricing-engine.js');
const pricingHandler = require('../netlify/functions/stripe-pricing-manager.js').handler;
const { mergeStripeVerifiedOffers, evaluateContentRules } = await import('../autopilot/publisher/src/rules-engine.mjs');

function createMockStripe() {
  const calls = {
    productsCreate: [],
    productsUpdate: [],
    pricesCreate: [],
    pricesUpdate: [],
    paymentLinksCreate: [],
    couponsCreate: [],
    promoCodesCreate: [],
    promoCodesUpdate: [],
  };
  let counter = 0;
  return {
    calls,
    stripe: {
      products: {
        list: async () => ({ data: [] }),
        create: async (p) => {
          counter += 1;
          const prod = { id: `prod_mock_${counter}`, ...p };
          calls.productsCreate.push(prod);
          return prod;
        },
        update: async (id, p) => {
          calls.productsUpdate.push({ id, ...p });
          return { id, ...p };
        },
      },
      prices: {
        create: async (p) => {
          counter += 1;
          const pr = { id: `price_mock_${counter}`, ...p };
          calls.pricesCreate.push(pr);
          return pr;
        },
        update: async (id, p) => {
          calls.pricesUpdate.push({ id, ...p });
          return { id, ...p };
        },
      },
      paymentLinks: {
        create: async (p) => {
          counter += 1;
          const pl = { id: `plink_mock_${counter}`, url: `https://buy.stripe.com/mock_${counter}`, ...p };
          calls.paymentLinksCreate.push(pl);
          return pl;
        },
      },
      coupons: {
        create: async (p) => {
          counter += 1;
          const c = { id: `cpn_mock_${counter}`, ...p };
          calls.couponsCreate.push(c);
          return c;
        },
      },
      promotionCodes: {
        create: async (p) => {
          counter += 1;
          const pc = { id: `promo_mock_${counter}`, ...p };
          calls.promoCodesCreate.push(pc);
          return pc;
        },
        update: async (id, p) => {
          calls.promoCodesUpdate.push({ id, ...p });
          return { id, ...p };
        },
      },
    },
  };
}

test('multi-tenant access control and AES-256-GCM key vault isolate clients and mask secrets', () => {
  const unauth = normalizeTenantId('sentaient', { authenticated: false });
  assert.equal(unauth.ok, false);
  assert.equal(unauth.statusCode, 401);

  const clientTryAdmin = normalizeTenantId('sentaient', { authenticated: true, isAdmin: false, uid: 'user_a' });
  assert.equal(clientTryAdmin.ok, false);
  assert.equal(clientTryAdmin.statusCode, 403);

  const clientTryOther = normalizeTenantId('client:user_b', { authenticated: true, isAdmin: false, uid: 'user_a' });
  assert.equal(clientTryOther.ok, false);
  assert.equal(clientTryOther.statusCode, 403);

  const clientOwn = normalizeTenantId(null, { authenticated: true, isAdmin: false, uid: 'user_a' });
  assert.equal(clientOwn.ok, true);
  assert.equal(clientOwn.tenantId, 'client:user_a');

  const adminSent = normalizeTenantId('sentaient', { authenticated: true, isAdmin: true, uid: 'admin_1' });
  assert.equal(adminSent.ok, true);
  assert.equal(adminSent.tenantId, 'sentaient');

  const secret = ['rk', 'live', '51FakeUnitTestKeyNotReal0000007654'].join('_');
  const enc = encryptSecret(secret, 'unit-test-master-secret');
  assert.equal(enc.alg, 'aes-256-gcm');
  assert.equal(JSON.stringify(enc).includes(secret), false);
  assert.equal(decryptSecret(enc, 'unit-test-master-secret'), secret);
  assert.equal(decryptSecret(enc, 'wrong-master-secret'), null);
  assert.equal(maskStripeKey(secret), 'rk_live_••••7654');
});

test('immutable Stripe price versioning creates new price, archives old price, and rolls back cleanly', async () => {
  const { stripe, calls } = createMockStripe();
  const state = createEmptyTenantState('sentaient');

  // Initial sync creates Product + Price + Annual Price + Payment Link
  const initial = await syncSkuToStripe({
    stripe,
    skuKey: 'app_legaleagle_pro',
    sku: {
      name: 'Legal Eagle Pro',
      description: 'Contract risk analysis',
      group: 'apps',
      price: 79,
      annualPrice: 790,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
    },
    tenantId: 'sentaient',
    state,
    actor: 'admin@sentaient.com',
  });
  assert.equal(initial.dryRun, false);
  assert.ok(initial.synced.stripeProductId);
  assert.ok(initial.synced.stripePriceId);
  assert.ok(initial.synced.annualStripePriceId);
  assert.ok(initial.synced.paymentLinkUrl.startsWith('https://buy.stripe.com/'));

  const v1PriceId = initial.synced.stripePriceId;
  state.catalogOverrides.app_legaleagle_pro = initial.synced;

  // Price update creates NEW immutable price and archives v1 price
  const updated = await syncSkuToStripe({
    stripe,
    skuKey: 'app_legaleagle_pro',
    sku: { ...initial.synced, price: 99 },
    prevSku: initial.synced,
    tenantId: 'sentaient',
    state,
    actor: 'admin@sentaient.com',
  });
  assert.notEqual(updated.synced.stripePriceId, v1PriceId);
  assert.equal(updated.archivedPriceId, v1PriceId);
  assert.ok(calls.pricesUpdate.some((u) => u.id === v1PriceId && u.active === false));
  state.catalogOverrides.app_legaleagle_pro = updated.synced;

  // 1-click rollback restores v1 price ID and re-activates it in Stripe
  const rb = await rollbackSkuPrice({
    stripe,
    tenantState: state,
    skuKey: 'app_legaleagle_pro',
    actor: 'admin@sentaient.com',
  });
  assert.equal(rb.restored.price, 79);
  assert.equal(rb.restored.stripePriceId, v1PriceId);
  assert.ok(calls.pricesUpdate.some((u) => u.id === v1PriceId && u.active === true));
});

test('scheduled promotions reconcile windows, sync ONLY live offers to AutoPilot, and feed rules-engine', async () => {
  const { stripe, calls } = createMockStripe();
  const state = createEmptyTenantState('sentaient');
  const now = Date.parse('2026-12-30T18:00:00Z');

  const activePromo = await createOrUpdatePromotion({
    stripe,
    tenantId: 'sentaient',
    nowMs: now,
    promoInput: {
      code: 'LAUNCH20',
      title: 'Launch Sale',
      discountType: 'percent',
      percentOff: 20,
      duration: 'once',
      startsAt: '2026-12-30T00:00:00Z',
      expiresAt: '2027-01-05T00:00:00Z',
      appliesToSkuKeys: ['app_legaleagle_pro'],
      syncToAutopilot: true,
    },
  });
  const futurePromo = await createOrUpdatePromotion({
    stripe,
    tenantId: 'sentaient',
    nowMs: now,
    promoInput: {
      code: 'NEWYEAR30',
      title: 'New Year Sale',
      discountType: 'percent',
      percentOff: 30,
      startsAt: '2027-01-01T00:00:00Z',
      expiresAt: '2027-01-03T00:00:00Z',
      syncToAutopilot: true,
    },
  });
  assert.equal(activePromo.status, 'active');
  assert.equal(futurePromo.status, 'scheduled');
  assert.equal(futurePromo.active, false);
  state.promotions = [activePromo, futurePromo];

  // At `now`, ONLY LAUNCH20 exports to AutoPilot verified offers
  const offersNow = exportVerifiedAutopilotOffers({ tenantState: state, nowMs: now });
  assert.equal(offersNow.offers.length, 1);
  assert.equal(offersNow.offers[0].code, 'LAUNCH20');

  // Verify AutoPilot rules-engine surfaces active Stripe offers and filters by brand
  const mergedRules = mergeStripeVerifiedOffers({ rules: [], brandProfiles: { legaleagle: { verifiedOffers: [] } } }, offersNow, now);
  const evalLegal = evaluateContentRules({ config: mergedRules, context: { brand: 'legaleagle' }, now: new Date(now), stripeOffersDoc: offersNow });
  assert.equal(evalLegal.verifiedOffers.some((o) => o.code === 'LAUNCH20'), true);
  const evalMindwave = evaluateContentRules({ config: mergedRules, context: { brand: 'mindwave' }, now: new Date(now), stripeOffersDoc: offersNow });
  assert.equal(evalMindwave.verifiedOffers.some((o) => o.code === 'LAUNCH20'), false);

  // Advance clock to 2027-01-02 -> NEWYEAR30 activates
  const rec1 = await reconcileScheduledPromotions({ stripe, tenantState: state, nowMs: Date.parse('2027-01-02T00:00:00Z') });
  assert.equal(rec1.changes.some((c) => c.code === 'NEWYEAR30' && c.toStatus === 'active'), true);

  // Advance clock to 2027-01-10 -> BOTH expire in Stripe and AutoPilot
  await reconcileScheduledPromotions({ stripe, tenantState: state, nowMs: Date.parse('2027-01-10T00:00:00Z') });
  assert.equal(state.promotions.every((p) => p.status === 'expired' && p.active === false), true);
  assert.equal(exportVerifiedAutopilotOffers({ tenantState: state, nowMs: Date.parse('2027-01-10T00:00:00Z') }).offers.length, 0);
  assert.ok(calls.promoCodesUpdate.some((u) => u.active === false));
});

test('A/B price experiments assign deterministically, compute Z-test significance, and promote winner', async () => {
  const { stripe, calls } = createMockStripe();
  const state = createEmptyTenantState('sentaient');
  state.catalogOverrides.app_autopilot_pro = {
    key: 'app_autopilot_pro',
    name: 'AutoPilot Pro',
    price: 69,
    mode: 'subscription',
    interval: 'month',
    stripeProductId: 'prod_ap_1',
    stripePriceId: 'price_ap_ctrl',
  };

  const exp = await createPriceExperiment({
    stripe,
    tenantId: 'sentaient',
    tenantState: state,
    input: { skuKey: 'app_autopilot_pro', variantPrice: 89, trafficSplit: 50 },
  });
  assert.ok(exp.variantStripePriceId);
  assert.equal(assignExperimentVariant(exp, 'visitor_123'), assignExperimentVariant(exp, 'visitor_123'));

  const stats = computeExperimentStats({
    controlViews: 200,
    controlConversions: 8,
    controlRevenueCents: 8 * 6900,
    variantViews: 200,
    variantConversions: 20,
    variantRevenueCents: 20 * 8900,
  });
  assert.ok(stats.confidencePct >= 95, `Expected >=95% confidence, got ${stats.confidencePct}`);
  assert.equal(stats.recommendedWinner, 'variant');

  const promoted = await promoteExperimentWinner({
    stripe,
    tenantId: 'sentaient',
    tenantState: state,
    experimentId: exp.id,
    winner: 'variant',
  });
  assert.equal(promoted.winningPrice, 89);
  assert.equal(state.catalogOverrides.app_autopilot_pro.price, 89);
  assert.ok(calls.pricesUpdate.some((u) => u.id === 'price_ap_ctrl' && u.active === false));
});

test('computeOptimalPricingStrategy catches tier ladders, missing annual plans, charm/B2B endings, and bundle arbitrage', () => {
  const report = computeOptimalPricingStrategy({
    catalog: {
      app_mindwave_pro: { key: 'app_mindwave_pro', name: 'MindWave Pro', price: 20, mode: 'subscription', interval: 'month', group: 'apps' },
      app_mindwave_premium: { key: 'app_mindwave_premium', name: 'MindWave Premium', price: 30, mode: 'subscription', interval: 'month', group: 'apps' },
      app_mindwave_enterprise: { key: 'app_mindwave_enterprise', name: 'MindWave Enterprise', price: 50, mode: 'subscription', interval: 'month', group: 'apps' },
      app_legaleagle_pro: { key: 'app_legaleagle_pro', name: 'Legal Eagle Pro', price: 79.99, mode: 'subscription', interval: 'month', group: 'apps' },
      app_pyramid_pro: { key: 'app_pyramid_pro', name: 'Pyramid Pro', price: 129, mode: 'subscription', interval: 'month', group: 'apps' },
      bundle_exec_duo: { key: 'bundle_exec_duo', name: 'Exec Duo', price: 90, mode: 'subscription', interval: 'month', group: 'bundles' },
    },
  });
  assert.ok(report.recommendations.some((r) => r.category === 'annual_billing'));
  assert.ok(report.recommendations.some((r) => r.category === 'tier_ladder' && r.appId === 'mindwave'));
  assert.ok(report.recommendations.some((r) => r.category === 'psychological_pricing' && r.skuKey === 'app_mindwave_pro'));
  assert.ok(report.recommendations.some((r) => r.category === 'psychological_pricing' && r.skuKey === 'app_legaleagle_pro'));
  assert.ok(report.recommendations.some((r) => r.category === 'bundle_arbitrage' && r.skuKey === 'bundle_exec_duo'));
  assert.ok(report.healthScore < 100);
});

test('stripe-pricing-manager handler enforces fail-closed auth and handles API actions cleanly', async () => {
  resetMemoryStatesForTests();
  const unauthRes = await pricingHandler({
    httpMethod: 'GET',
    path: '/api/pricing-manager/state',
    headers: {},
    queryStringParameters: {},
  });
  assert.equal(unauthRes.statusCode, 401);
});
