const fs = require('fs');
const path = require('path');
const Stripe = require('stripe');
const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');
const {
  buildEffectiveCatalog,
  loadTenantPricingState,
  assignExperimentVariant,
  resolveStripeClientForTenant,
} = require('./lib/pricing-engine');

const CATALOG_PATH = path.resolve(__dirname, '../../matrix/server/stripe-catalog.json');

const FALLBACK_CATALOG = {
  aiReadinessAudit: { name: 'AI Readiness Audit', price: 997, currency: 'usd', mode: 'payment' },
  aiImplementationStarter: { name: 'AI Implementation — Growth', price: 4997, currency: 'usd', mode: 'payment' },
  aiImplementationPro: { name: 'AI Implementation — Pro', price: 9997, currency: 'usd', mode: 'payment' },
  aiImplementationMonthly: { name: 'AI Implementation Retainer', price: 1497, currency: 'usd', mode: 'subscription', interval: 'month' },
  enterpriseMonthly: { name: 'Enterprise AI Partnership', price: 2997, currency: 'usd', mode: 'subscription', interval: 'month' },
  stack_real_estate: { name: 'Real Estate & Asset Suite (4 Apps)', price: 185, currency: 'usd', mode: 'subscription', interval: 'month', credits: 1000 },
  stack_quant_finance: { name: 'Alpha, Quant & Treasury Suite (3 Apps)', price: 149, currency: 'usd', mode: 'subscription', interval: 'month', credits: 1000 },
  stack_autonomous_founder: { name: 'Autonomous Revenue & Ops Suite (4 Apps)', price: 219, currency: 'usd', mode: 'subscription', interval: 'month', credits: 1000 },
  stack_enterprise_infra: { name: 'AI CTO & Zero-Trust DevSecOps Suite (4 Apps)', price: 259, currency: 'usd', mode: 'subscription', interval: 'month', credits: 1000 },
  stack_peak_human: { name: 'Peak Human, Social & Play Suite (4 Apps)', price: 32.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 1500 },
  thruster: { name: 'Thruster — 500 Aether Credits', price: 2.99, currency: 'usd', mode: 'payment', credits: 500 },
  antigravity: { name: 'Antigravity — 1,200 Aether Credits', price: 5.99, currency: 'usd', mode: 'payment', credits: 1200 },
  warp: { name: 'Warp — 2,800 Aether Credits', price: 12.99, currency: 'usd', mode: 'payment', credits: 2800 },
  hyperdrive: { name: 'Hyperdrive — 6,500 Aether Credits', price: 29.99, currency: 'usd', mode: 'payment', credits: 6500 },
  lightspeed: { name: 'Lightspeed — 15,000 Aether Credits', price: 59.99, currency: 'usd', mode: 'payment', credits: 15000 },
  eventHorizon: { name: 'Event Horizon — 35,000 Aether Credits', price: 119.99, currency: 'usd', mode: 'payment', credits: 35000 },
  singularity: { name: 'Singularity — 100,000 Aether Credits', price: 299.99, currency: 'usd', mode: 'payment', credits: 100000 },
  proPilotMonthly: { name: 'Nirvana Pro Pilot Subscription', price: 14.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 2000 },
  aiCompanionMonthly: { name: 'AI Desktop Companion Subscription', price: 19.99, currency: 'usd', mode: 'subscription', interval: 'month' },
  autopilot_starter: { name: 'AutoPilot Starter — 1 Brand Workspace', price: 49, currency: 'usd', mode: 'subscription', interval: 'month', credits: 1500 },
  autopilot_pro: { name: 'AutoPilot Pro — 5 Brand Workspaces', price: 149, currency: 'usd', mode: 'subscription', interval: 'month', credits: 5000 },
  autopilot_agency: { name: 'AutoPilot Agency — Unlimited Client Brands', price: 399, currency: 'usd', mode: 'subscription', interval: 'month', credits: 15000 },
  mi_amor_cash_2: { name: 'Mi Amor — Spark Starter (2 Cash + 50 Gold)', price: 1.99, currency: 'usd', mode: 'payment', credits: 50 },
  mi_amor_cash_5: { name: 'Mi Amor — Date Night Pack (5 Cash + 150 Gold)', price: 4.99, currency: 'usd', mode: 'payment', credits: 150 },
  mi_amor_cash_10: { name: 'Mi Amor — Grand Romance (10 Cash + 400 Gold)', price: 9.99, currency: 'usd', mode: 'payment', credits: 400 },
  mi_amor_cash_25: { name: 'Mi Amor — Forever Collection (25 Cash + 1,200 Gold)', price: 24.99, currency: 'usd', mode: 'payment', credits: 1200 },
};

const PYRAMID_VERTICAL_PRICES = Object.freeze({
  marketing_agency: [90, 180, 350],
  academic_studio: [50, 100, 150],
  media_localization: [80, 160, 300],
  bug_bounty: [60, 150, 500],
  legal_compliance: [75, 175, 450],
  finance_quant: [70, 160, 380],
  sales_outreach: [65, 140, 320],
  customer_retention: [60, 130, 290],
  ecommerce_ops: [55, 125, 280],
  clinical_research: [85, 180, 420],
});

function loadCatalog() {
  try {
    if (fs.existsSync(CATALOG_PATH)) {
      return { ...FALLBACK_CATALOG, ...JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8')) };
    }
  } catch {}
  return { ...FALLBACK_CATALOG };
}

function getTierForProductKey(productKey) {
  if (!productKey) return 'Passport Member';
  if (productKey === 'autopilot_agency') return 'Autopilot Agency';
  if (productKey === 'autopilot_pro') return 'Autopilot Pro';
  if (productKey === 'autopilot_starter') return 'Autopilot Starter';
  if (productKey === 'enterpriseMonthly' || productKey === 'aiImplementationPro') return 'Enterprise';
  if (productKey.startsWith('stack_')) return 'Pro Stack';
  if (
    productKey.startsWith('bundle_') ||
    productKey === 'aiImplementationStarter' ||
    productKey === 'aiImplementationMonthly' ||
    productKey === 'aiCompanionMonthly' ||
    productKey === 'proPilotMonthly'
  ) {
    return 'Premium';
  }
  return null;
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });
  const jsonResponse = (statusCode, payload) => ({
    statusCode,
    headers,
    body: JSON.stringify(payload),
  });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const reqPath = event.path || '';
  const supabaseCfg = getSupabaseServiceConfig();
  const qTenant = String(event.queryStringParameters?.tenantId || '').trim();
  let effectiveTenantId = qTenant && qTenant.startsWith('client:') ? qTenant : 'sentaient';
  let tenantState = await loadTenantPricingState({ tenantId: effectiveTenantId, supabaseCfg });
  const baseCatalog = loadCatalog();
  const dynamicCatalog = buildEffectiveCatalog({ tenantId: effectiveTenantId, tenantState });
  const catalog = effectiveTenantId === 'sentaient' ? { ...baseCatalog, ...dynamicCatalog } : dynamicCatalog;

  let resolvedStripe = resolveStripeClientForTenant({ tenantId: effectiveTenantId, tenantState, env: process.env });
  let stripe = resolvedStripe.stripe;
  let stripeOpts = resolvedStripe.stripeOpts || {};
  const secretKey = process.env.STRIPE_SECRET_KEY || '';
  const origin =
    event.headers?.origin ||
    (event.headers?.host ? `https://${event.headers.host}` : 'https://sentaient.com');

  try {
    if (reqPath.endsWith('/catalog') && event.httpMethod === 'GET') {
      return jsonResponse(200, { catalog });
    }

    if (reqPath.endsWith('/status') && event.httpMethod === 'GET') {
      if (!stripe) return jsonResponse(200, { configured: false });
      const acct = await stripe.accounts.retrieve();
      return jsonResponse(200, {
        configured: true,
        livemode: secretKey.startsWith('sk_live_'),
        accountId: acct.id,
        businessName: acct.business_profile?.name || acct.id,
      });
    }

    if (reqPath.endsWith('/verify-session') && event.httpMethod === 'GET') {
      const sessionId = event.queryStringParameters?.session_id;
      if (!stripe || !sessionId) return jsonResponse(200, { verified: false });
      const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['line_items'] });
      const firstItem = session.line_items?.data?.[0];
      return jsonResponse(200, {
        verified: true,
        id: session.id,
        status: session.status,
        paymentStatus: session.payment_status,
        amountTotalDollars: typeof session.amount_total === 'number' ? session.amount_total / 100 : null,
        currency: (session.currency || 'usd').toUpperCase(),
        customerEmail: session.customer_details?.email || session.customer_email || null,
        productKey: session.metadata?.productKey || null,
        productName: firstItem?.description || session.metadata?.productKey || 'sentAIent Order',
        credits: Number(session.metadata?.credits || 0),
        stackId: session.metadata?.stackId || null,
        tierGranted: session.metadata?.tierGranted || null,
      });
    }

    if (event.httpMethod === 'POST') {
      const rl = checkRateLimit(`stripe-checkout:${getClientIp(event)}`, 25, 60_000);
      if (!rl.allowed) {
        return {
          statusCode: 429,
          headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
          body: JSON.stringify({ error: 'Too many checkout attempts. Please wait a minute.' }),
        };
      }

      const parsedBody = parseJsonBody(event, 64_000);
      if (!parsedBody.ok) {
        return jsonResponse(parsedBody.statusCode, { error: parsedBody.error });
      }
      const body = parsedBody.data;
      const auth = await verifyBearerAuth(event);

      // Multi-tenant client checkout support (client:* routes directly through client's Stripe account)
      const bodyTenant = typeof body.tenantId === 'string' && body.tenantId.startsWith('client:') ? body.tenantId.trim() : null;
      if (bodyTenant && bodyTenant !== effectiveTenantId) {
        effectiveTenantId = bodyTenant;
        tenantState = await loadTenantPricingState({ tenantId: effectiveTenantId, supabaseCfg });
        resolvedStripe = resolveStripeClientForTenant({ tenantId: effectiveTenantId, tenantState, env: process.env });
        stripe = resolvedStripe.stripe;
        stripeOpts = resolvedStripe.stripeOpts || {};
      }
      const postCatalog = effectiveTenantId === 'sentaient'
        ? catalog
        : buildEffectiveCatalog({ tenantId: effectiveTenantId, tenantState });

      const isPyramidCreate = reqPath.includes('/api/checkout/create');
      let effectivePrice = 0;
      let effectiveMode = 'payment';
      let effectiveInterval = 'month';
      let effectiveName = 'sentAIent Order';
      let effectiveDesc = '';
      let effectiveCurrency = 'usd';
      let item = null;
      let effectiveProductKey = '';
      let extraMetadata = {};

      if (isPyramidCreate) {
        const verticalId = String(body.venture_type || '').trim();
        const tierIndex = Number(body.tier_id ?? body.tierId);
        const verticalTiers = PYRAMID_VERTICAL_PRICES[verticalId];
        if (!verticalTiers || !Number.isInteger(tierIndex) || tierIndex < 0 || tierIndex >= verticalTiers.length) {
          return jsonResponse(400, {
            error: 'Invalid venture_type or tier_id for Pyramid OS order.',
          });
        }
        effectivePrice = verticalTiers[tierIndex];
        effectiveMode = 'payment';
        effectiveName = `Pyramid OS — ${String(body.tier_title || 'Autonomous Venture Tier').slice(0, 80)}`;
        effectiveDesc = `Venture Vertical: ${verticalId}`;
        effectiveProductKey = `pyramid_${verticalId}_tier_${tierIndex}`;
        extraMetadata = { venture_type: verticalId, tier_id: String(tierIndex) };
      } else {
        effectiveProductKey = typeof body.productKey === 'string' ? body.productKey.trim() : '';
        item = effectiveProductKey ? postCatalog[effectiveProductKey] : null;
        if (!item) {
          return jsonResponse(400, {
            error: 'Invalid or unknown productKey. Client-defined pricing is not permitted.',
          });
        }

        const requestedAnnual = body.billingInterval === 'year' && item.mode === 'subscription' && Number(item.annualPrice) > 0;
        effectiveMode = item.mode === 'subscription' ? 'subscription' : 'payment';
        effectiveInterval = requestedAnnual ? 'year' : (item.interval === 'year' ? 'year' : 'month');
        effectiveName = item.name || effectiveProductKey;
        effectiveDesc = item.description || '';
        effectiveCurrency = (item.currency || 'usd').toLowerCase();

        const basePrice = requestedAnnual ? Number(item.annualPrice) : Number(item.price || 0);
        if (effectiveProductKey.startsWith('stack_') && body.teamSize && ['solo', 'growth', 'enterprise'].includes(body.teamSize)) {
          const mult = body.teamSize === 'solo' ? 0.7 : body.teamSize === 'enterprise' ? 1.6 : 1.0;
          effectivePrice = body.teamSize === 'growth' ? basePrice : Math.round((basePrice * mult) / 10) * 10;
        } else {
          effectivePrice = basePrice;
        }

        // Sticky deterministic A/B price experiment assignment
        if (!requestedAnnual && item.activeExperimentId) {
          const exp = (tenantState.experiments || []).find((e) => e.id === item.activeExperimentId && e.status === 'active');
          if (exp) {
            const visitorKey = body.visitorId || body.clientReferenceId || auth.uid || getClientIp(event);
            const variant = assignExperimentVariant(exp, visitorKey);
            extraMetadata.experimentId = exp.id;
            extraMetadata.variantId = variant;
            if (variant === 'variant' && Number(exp.variantPrice) > 0) {
              effectivePrice = Number(exp.variantPrice);
              if (exp.variantStripePriceId) {
                item = { ...item, stripePriceId: exp.variantStripePriceId, price: effectivePrice };
              }
            }
          }
        }
        extraMetadata.tenantId = effectiveTenantId;
        if (requestedAnnual && item.annualStripePriceId) {
          item = { ...item, stripePriceId: item.annualStripePriceId, price: effectivePrice, interval: 'year' };
        }
        if (body.metadata && typeof body.metadata === 'object') {
          for (const [k, v] of Object.entries(body.metadata)) {
            if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
              extraMetadata[k] = String(v).slice(0, 200);
            }
          }
        }
      }

      if (!effectivePrice || effectivePrice <= 0) {
        return jsonResponse(400, { error: 'Invalid catalog product price.' });
      }

      if (!stripe) {
        if (item?.paymentLinkUrl) {
          return isPyramidCreate
            ? jsonResponse(200, { success: true, checkout_session: { checkout_url: item.paymentLinkUrl, session_id: 'plink' } })
            : jsonResponse(200, { ok: true, url: item.paymentLinkUrl, sessionId: 'plink', via: 'payment_link' });
        }
        return jsonResponse(503, { error: 'STRIPE_SECRET_KEY is not configured in environment.' });
      }

      const canUsePriceId =
        Boolean(item?.stripePriceId) &&
        !item.needsStripeSync &&
        Math.abs(effectivePrice - Number(item.price)) < 0.005 &&
        effectiveMode === item.mode;

      const quantity = Math.max(1, Math.min(20, Math.floor(Number(body.quantity) || 1)));
      const lineItem = canUsePriceId
        ? { price: item.stripePriceId, quantity }
        : {
            price_data: {
              currency: effectiveCurrency,
              unit_amount: Math.round(effectivePrice * 100),
              product_data: {
                name: effectiveName,
                ...(effectiveDesc ? { description: effectiveDesc } : {}),
              },
              ...(effectiveMode === 'subscription' ? { recurring: { interval: effectiveInterval } } : {}),
            },
            quantity,
          };

      const rawSuccess = isPyramidCreate ? '/pyramid/order?success=true' : body.successPath || '/checkout-success';
      const rawCancel = isPyramidCreate ? '/pyramid' : body.cancelPath || '/pricing';
      const successPath = String(rawSuccess).startsWith('/') ? rawSuccess : '/checkout-success';
      const cancelPath = String(rawCancel).startsWith('/') ? rawCancel : '/pricing';
      const joinChar = successPath.includes('?') ? '&' : '?';

      const verifiedEmail =
        (auth.authenticated && auth.email) ||
        (typeof body.customerEmail === 'string' && body.customerEmail.includes('@')
          ? body.customerEmail.trim()
          : typeof body.client_email === 'string' && body.client_email.includes('@')
          ? body.client_email.trim()
          : null);
      const clientReferenceId =
        (auth.authenticated && auth.uid) ||
        (typeof body.clientReferenceId === 'string' && body.clientReferenceId.trim()
          ? body.clientReferenceId.trim()
          : verifiedEmail || null);

      const tierGranted = getTierForProductKey(effectiveProductKey);
      const sessionMetadata = {
        productKey: effectiveProductKey,
        ...(item?.credits ? { credits: String(item.credits) } : {}),
        ...(effectiveProductKey === 'proPilotMonthly' ? { type: 'pro_pilot', proPilot: 'true' } : {}),
        ...(tierGranted ? { tierGranted } : {}),
        ...(verifiedEmail ? { passport_email: verifiedEmail.toLowerCase() } : {}),
        ...extraMetadata,
      };
      let discounts = null;
      const requestedPromoCode = typeof body.promoCode === 'string' ? body.promoCode.trim().toUpperCase() : '';
      if (requestedPromoCode) {
        try {
          const pcList = await stripe.promotionCodes.list({ code: requestedPromoCode, active: true, limit: 1 }, stripeOpts);
          if (pcList?.data?.[0]?.id) {
            discounts = [{ promotion_code: pcList.data[0].id }];
            extraMetadata.promoCode = requestedPromoCode;
            sessionMetadata.promoCode = requestedPromoCode;
          }
        } catch {
          // Fall back gracefully to allow_promotion_codes UI
        }
      }

      const session = await stripe.checkout.sessions.create({
        mode: effectiveMode,
        line_items: [lineItem],
        ...(discounts ? { discounts } : { allow_promotion_codes: true }),
        billing_address_collection: effectiveMode === 'subscription' ? 'required' : 'auto',
        success_url: `${origin}${successPath}${joinChar}session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}${cancelPath}`,
        ...(clientReferenceId ? { client_reference_id: String(clientReferenceId).slice(0, 180) } : {}),
        ...(verifiedEmail ? { customer_email: verifiedEmail } : {}),
        ...(effectiveMode === 'subscription' ? { subscription_data: { metadata: sessionMetadata } } : {}),
        metadata: sessionMetadata,
      }, stripeOpts);

      if (isPyramidCreate) {
        return jsonResponse(200, {
          success: true,
          checkout_session: { checkout_url: session.url, session_id: session.id },
        });
      }
      return jsonResponse(200, { ok: true, url: session.url, sessionId: session.id, via: 'checkout_session' });
    }

    return jsonResponse(404, { error: 'Route not found' });
  } catch (err) {
    console.error('[Stripe Checkout Error]', err?.message || err);
    return jsonResponse(500, { error: 'Unable to create Stripe checkout session.' });
  }
};
