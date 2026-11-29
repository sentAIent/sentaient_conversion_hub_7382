import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Stripe from 'stripe';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MATRIX_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(MATRIX_ROOT, '..');
const CATALOG_FILE = path.join(__dirname, 'stripe-catalog.json');
const LOCAL_ENV_FILE = path.join(WORKSPACE_ROOT, '.env.local');
const ROOT_ENV_FILE = path.join(WORKSPACE_ROOT, '.env');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const k = line.slice(0, eqIdx).trim();
    const v = line.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    out[k] = v;
  }
  return out;
}

export function resolveStripeKeys() {
  const rootEnv = parseEnvFile(ROOT_ENV_FILE);
  const localEnv = parseEnvFile(LOCAL_ENV_FILE);
  const secretKey =
    process.env.STRIPE_SECRET_KEY ||
    localEnv.STRIPE_SECRET_KEY ||
    rootEnv.STRIPE_SECRET_KEY ||
    '';
  const publishableKey =
    process.env.VITE_STRIPE_PUBLISHABLE_KEY ||
    localEnv.VITE_STRIPE_PUBLISHABLE_KEY ||
    rootEnv.VITE_STRIPE_PUBLISHABLE_KEY ||
    '';
  const webhookSecret =
    process.env.STRIPE_WEBHOOK_SECRET ||
    localEnv.STRIPE_WEBHOOK_SECRET ||
    rootEnv.STRIPE_WEBHOOK_SECRET ||
    '';

  const validSecret = /^sk_(test|live)_[A-Za-z0-9]+/.test(secretKey) ? secretKey : '';
  const validPub = /^pk_(test|live)_[A-Za-z0-9]+/.test(publishableKey) ? publishableKey : '';
  return { secretKey: validSecret, publishableKey: validPub, webhookSecret };
}

function getStripeClient(explicitSecretKey = '') {
  const { secretKey } = resolveStripeKeys();
  const key = explicitSecretKey || secretKey;
  if (!key || !/^sk_(test|live)_[A-Za-z0-9]+/.test(key)) return null;
  return new Stripe(key);
}

function maskKey(key) {
  if (!key || key.length < 12) return '';
  return `${key.slice(0, 8)}••••••••${key.slice(-4)}`;
}

export function getDefaultCatalog() {
  return {
    // 1. Flagship Consulting & Retainers (/pricing)
    aiReadinessAudit: {
      key: 'aiReadinessAudit',
      group: 'consulting',
      name: 'AI Readiness Audit',
      description: '2-hour deep-dive session, process analysis, prioritized AI roadmap & ROI projections.',
      price: 997,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 0,
    },
    aiImplementationStarter: {
      key: 'aiImplementationStarter',
      group: 'consulting',
      name: 'AI Implementation — Growth',
      description: 'Full custom AI solution, CRM/email integrations, team training & 90-day support.',
      price: 4997,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 0,
    },
    aiImplementationPro: {
      key: 'aiImplementationPro',
      group: 'consulting',
      name: 'AI Implementation — Pro',
      description: 'Multi-agent enterprise deployment, custom workflows, RAG knowledge base & SLA.',
      price: 9997,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 0,
    },
    aiImplementationMonthly: {
      key: 'aiImplementationMonthly',
      group: 'consulting',
      name: 'AI Implementation Retainer',
      description: 'Ongoing monthly AI engineering, optimization & priority queue.',
      price: 1497,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 0,
    },
    enterpriseMonthly: {
      key: 'enterpriseMonthly',
      group: 'consulting',
      name: 'Enterprise AI Partnership',
      description: 'Dedicated AI engineer, unlimited AI solutions, custom APIs, 24/7 SLA & white-label.',
      price: 2997,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 0,
    },

    // 2. Role-Based AI Stack Builder Bundles
    stack_real_estate: {
      key: 'stack_real_estate',
      group: 'stacks',
      name: 'Real Estate & Geospatial Stack',
      description: 'Sphinx + Legal Eagle + Liquid + Maya unified Passport bundle.',
      price: 1497,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 1000,
    },
    stack_quant_finance: {
      key: 'stack_quant_finance',
      group: 'stacks',
      name: 'Quant & Financial Intelligence Stack',
      description: 'Contango + Liquid + FantasyQuant unified Passport bundle.',
      price: 1997,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 1000,
    },
    stack_autonomous_founder: {
      key: 'stack_autonomous_founder',
      group: 'stacks',
      name: 'Autonomous Revenue & Growth Stack',
      description: 'Pyramid + AutoPilot + Maya + Matrix + Legal Eagle unified Passport bundle.',
      price: 1497,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 1000,
    },
    stack_enterprise_infra: {
      key: 'stack_enterprise_infra',
      group: 'stacks',
      name: 'AI CTO & Zero-Trust Stack',
      description: 'LightSpeed + Matrix + Legal Eagle unified Passport bundle.',
      price: 2497,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 1000,
    },
    stack_peak_human: {
      key: 'stack_peak_human',
      group: 'stacks',
      name: 'Peak Performance & Network Stack',
      description: 'MindWave + Elevate + Icebreaker unified Passport bundle.',
      price: 497,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 1000,
    },

    // 3. Aether Credit Packs & Companion Subscriptions (CreditStore)
    thruster: {
      key: 'thruster',
      group: 'credits',
      name: 'Thruster — 500 Aether Credits',
      description: '500 Aether Credits across Interstellar & sentAIent AI tools.',
      price: 2.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 500,
    },
    antigravity: {
      key: 'antigravity',
      group: 'credits',
      name: 'Antigravity — 1,200 Aether Credits',
      description: '1,200 Aether Credits (+20% Bonus).',
      price: 5.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 1200,
    },
    warp: {
      key: 'warp',
      group: 'credits',
      name: 'Warp — 2,800 Aether Credits',
      description: '2,800 Aether Credits (+24% Bonus).',
      price: 12.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 2800,
    },
    hyperdrive: {
      key: 'hyperdrive',
      group: 'credits',
      name: 'Hyperdrive — 6,500 Aether Credits',
      description: '6,500 Aether Credits (+30% Bonus — Most Popular).',
      price: 29.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 6500,
    },
    lightspeed: {
      key: 'lightspeed',
      group: 'credits',
      name: 'Lightspeed — 15,000 Aether Credits',
      description: '15,000 Aether Credits (+36% Bonus).',
      price: 59.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 15000,
    },
    eventHorizon: {
      key: 'eventHorizon',
      group: 'credits',
      name: 'Event Horizon — 35,000 Aether Credits',
      description: '35,000 Aether Credits (+46% Bonus).',
      price: 119.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 35000,
    },
    singularity: {
      key: 'singularity',
      group: 'credits',
      name: 'Singularity — 100,000 Aether Credits',
      description: '100,000 Aether Credits (+67% Bonus — Elite Tier).',
      price: 299.99,
      currency: 'usd',
      mode: 'payment',
      interval: null,
      credits: 100000,
    },
    proPilotMonthly: {
      key: 'proPilotMonthly',
      group: 'credits',
      name: 'Nirvana Pro Pilot Subscription',
      description: '2,000 monthly Aether Credits + exclusive ships & skins.',
      price: 14.99,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 2000,
    },
    aiCompanionMonthly: {
      key: 'aiCompanionMonthly',
      group: 'credits',
      name: 'AI Desktop Companion Subscription',
      description: 'Proactive AI Companion with local Screenpipe & voice copilot.',
      price: 19.99,
      currency: 'usd',
      mode: 'subscription',
      interval: 'month',
      credits: 0,
    },

    // 4. All 14 Portfolio Standalone App Pro Subscriptions
    app_matrix_pro: { key: 'app_matrix_pro', group: 'apps', name: 'Matrix Pro (Autonomous Engineering Lab)', description: 'Unlimited multi-agent builds, store bundles & CI autopilot.', price: 99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_autopilot_pro: { key: 'app_autopilot_pro', group: 'apps', name: 'AutoPilot Pro (Marketing Studio)', description: 'Omnichannel AI ad creative, social queue & ROAS attribution.', price: 79, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_fantasy_quant_pro: { key: 'app_fantasy_quant_pro', group: 'apps', name: 'FantasyQuant Pro (Sports Quant + DFS)', description: 'Real-time +EV arbitrage scanner, Monte Carlo sims & DFS optimizer.', price: 49, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_pyramid_pro: { key: 'app_pyramid_pro', group: 'apps', name: 'Pyramid Pro (Autonomous Profit Engine)', description: 'Executive multi-agent hierarchy, P&L optimization & dubbing studio.', price: 149, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_liquid_pro: { key: 'app_liquid_pro', group: 'apps', name: 'Liquid Pro (AI Accounting, Tax & Crypto)', description: 'Automated GAAP ledger, multi-chain cost basis & tax-loss harvesting.', price: 59, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_contango_pro: { key: 'app_contango_pro', group: 'apps', name: 'Contango Pro (Quant Trading Terminal)', description: 'Futures curve analytics, walk-forward backtester & live OMS.', price: 129, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_icebreaker_pro: { key: 'app_icebreaker_pro', group: 'apps', name: 'Icebreaker VIP & Venue Pass', description: 'Unlimited proximity prompts, Ghost Mode & VIP local merchant perks.', price: 14.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_maya_pro: { key: 'app_maya_pro', group: 'apps', name: 'Maya Pro (3D Realtime Voice Companion)', description: 'Unlimited full-duplex WebRTC voice, episodic memory & custom avatars.', price: 24.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_legaleagle_pro: { key: 'app_legaleagle_pro', group: 'apps', name: 'Legal Eagle Pro (AI Contract Defense)', description: 'Unlimited PDF/DOCX redlining, citation grounding & playbook audits.', price: 89, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_lightspeed_pro: { key: 'app_lightspeed_pro', group: 'apps', name: 'LightSpeed Pro (AI CTO & FinOps)', description: 'Zero-ops cloud provisioning, autonomous RCA & FinOps right-sizing.', price: 99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_sphinx_pro: { key: 'app_sphinx_pro', group: 'apps', name: 'Sphinx Pro (Geospatial & Threat Intel)', description: 'Live 3D geospatial recon, parcel/asset analytics & SitRep briefs.', price: 119, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_elevate_pro: { key: 'app_elevate_pro', group: 'apps', name: 'Elevate Pro (3D Freeride & Mountain)', description: 'All alpine zones, custom board quiver, powder alerts & AI coach.', price: 9.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_mindwave_pro: { key: 'app_mindwave_pro', group: 'apps', name: 'MindWave Pro (Neuro-Acoustic DSP)', description: 'Full clinical entrainment spectrum, custom stem mixer & offline mode.', price: 9.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
    app_interstellar_pro: { key: 'app_interstellar_pro', group: 'apps', name: 'Interstellar Commander Pass', description: 'All procedural sectors, fleet command tiers & cloud galaxy saves.', price: 12.99, currency: 'usd', mode: 'subscription', interval: 'month', credits: 1500 },
  };
}

export function loadCatalog() {
  const defaults = getDefaultCatalog();
  if (!fs.existsSync(CATALOG_FILE)) {
    fs.writeFileSync(CATALOG_FILE, JSON.stringify(defaults, null, 2));
    return defaults;
  }
  try {
    const saved = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
    return { ...defaults, ...saved };
  } catch {
    return defaults;
  }
}

export function saveCatalog(catalog) {
  fs.writeFileSync(CATALOG_FILE, JSON.stringify(catalog, null, 2));
  return catalog;
}

export function upsertCatalogItem(input) {
  if (!input || !input.key) throw new Error('Missing item key');
  const cleanKey = String(input.key).trim().replace(/[^A-Za-z0-9_-]/g, '_');
  const numericPrice = Number(input.price);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    throw new Error('Price must be a positive dollar amount');
  }
  const mode = input.mode === 'subscription' ? 'subscription' : 'payment';
  const interval = mode === 'subscription' ? (input.interval === 'year' ? 'year' : 'month') : null;

  const currentCatalog = loadCatalog();
  const prev = currentCatalog[cleanKey] || {};
  const priceChanged =
    prev.price !== numericPrice ||
    prev.mode !== mode ||
    prev.interval !== interval ||
    prev.currency !== (input.currency || prev.currency || 'usd');

  const updatedItem = {
    ...prev,
    key: cleanKey,
    group: input.group || prev.group || 'custom',
    name: String(input.name || prev.name || cleanKey).trim(),
    description: String(input.description ?? prev.description ?? '').trim(),
    price: Math.round(numericPrice * 100) / 100,
    currency: (input.currency || prev.currency || 'usd').toLowerCase(),
    mode,
    interval,
    credits: Number(input.credits ?? prev.credits ?? 0) || 0,
    needsStripeSync: prev.stripePriceId ? priceChanged || Boolean(prev.needsStripeSync) : true,
    updatedAt: new Date().toISOString(),
  };

  const nextCatalog = { ...currentCatalog, [cleanKey]: updatedItem };
  saveCatalog(nextCatalog);
  return { item: updatedItem, catalog: nextCatalog };
}

export async function getStripeStatus() {
  const { secretKey, publishableKey, webhookSecret } = resolveStripeKeys();
  if (!secretKey) {
    return {
      configured: false,
      livemode: false,
      maskedSecretKey: '',
      publishableKey: publishableKey || '',
      hasWebhookSecret: Boolean(webhookSecret),
      accountId: null,
      businessName: null,
    };
  }

  try {
    const stripe = getStripeClient(secretKey);
    const acct = await stripe.accounts.retrieve();
    return {
      configured: true,
      livemode: secretKey.startsWith('sk_live_'),
      maskedSecretKey: maskKey(secretKey),
      publishableKey: publishableKey || '',
      hasWebhookSecret: Boolean(webhookSecret),
      accountId: acct.id,
      businessName: acct.business_profile?.name || acct.settings?.dashboard?.display_name || acct.email || acct.id,
    };
  } catch (err) {
    return {
      configured: false,
      livemode: secretKey.startsWith('sk_live_'),
      maskedSecretKey: maskKey(secretKey),
      publishableKey: publishableKey || '',
      hasWebhookSecret: Boolean(webhookSecret),
      error: err.message,
    };
  }
}

export async function saveStripeCredentials({ secretKey, publishableKey, webhookSecret }) {
  const trimmedSecret = (secretKey || '').trim();
  if (!/^sk_(test|live)_[A-Za-z0-9]+/.test(trimmedSecret)) {
    throw new Error('Invalid Stripe Secret Key. Must start with sk_test_ or sk_live_.');
  }

  // Validate against live Stripe API before persisting
  const testClient = new Stripe(trimmedSecret);
  const acct = await testClient.accounts.retrieve();

  const existingLocal = parseEnvFile(LOCAL_ENV_FILE);
  const nextLocal = {
    ...existingLocal,
    STRIPE_SECRET_KEY: trimmedSecret,
  };
  if (publishableKey && /^pk_(test|live)_[A-Za-z0-9]+/.test(publishableKey.trim())) {
    nextLocal.VITE_STRIPE_PUBLISHABLE_KEY = publishableKey.trim();
    process.env.VITE_STRIPE_PUBLISHABLE_KEY = publishableKey.trim();
  }
  if (webhookSecret && webhookSecret.trim().startsWith('whsec_')) {
    nextLocal.STRIPE_WEBHOOK_SECRET = webhookSecret.trim();
    process.env.STRIPE_WEBHOOK_SECRET = webhookSecret.trim();
  }
  process.env.STRIPE_SECRET_KEY = trimmedSecret;

  const serialized = Object.entries(nextLocal)
    .map(([k, v]) => `${k}=${v}`)
    .join('\n') + '\n';
  fs.writeFileSync(LOCAL_ENV_FILE, serialized, { mode: 0o600 });

  return {
    configured: true,
    livemode: trimmedSecret.startsWith('sk_live_'),
    accountId: acct.id,
    businessName: acct.business_profile?.name || acct.settings?.dashboard?.display_name || acct.email || acct.id,
    maskedSecretKey: maskKey(trimmedSecret),
  };
}

export async function syncItemWithStripe(key, originUrl = 'https://sentaient.com') {
  const stripe = getStripeClient();
  if (!stripe) {
    throw new Error('Stripe Secret Key is not configured. Enter your sk_test_ or sk_live_ key above first.');
  }

  const catalog = loadCatalog();
  const item = catalog[key];
  if (!item) throw new Error(`Catalog SKU "${key}" not found.`);

  let productId = item.stripeProductId;
  if (productId) {
    try {
      await stripe.products.update(productId, {
        name: item.name,
        description: item.description || undefined,
        metadata: { sentaientKey: item.key, group: item.group || 'general' },
      });
    } catch {
      productId = null;
    }
  }

  if (!productId) {
    const product = await stripe.products.create({
      name: item.name,
      description: item.description || undefined,
      metadata: { sentaientKey: item.key, group: item.group || 'general' },
    });
    productId = product.id;
  }

  const unitAmount = Math.round(Number(item.price) * 100);
  const pricePayload = {
    product: productId,
    unit_amount: unitAmount,
    currency: item.currency || 'usd',
    metadata: { sentaientKey: item.key, credits: String(item.credits || 0) },
  };
  if (item.mode === 'subscription') {
    pricePayload.recurring = { interval: item.interval === 'year' ? 'year' : 'month' };
  }

  const createdPrice = await stripe.prices.create(pricePayload);

  // Deactivate superseded price so old prices cannot be accidentally billed
  if (item.stripePriceId && item.stripePriceId !== createdPrice.id) {
    try {
      await stripe.prices.update(item.stripePriceId, { active: false });
    } catch {}
  }

  // Provision a direct shareable buy.stripe.com Payment Link
  const cleanOrigin = originUrl.replace(/\/$/, '');
  const paymentLink = await stripe.paymentLinks.create({
    line_items: [{ price: createdPrice.id, quantity: 1 }],
    allow_promotion_codes: true,
    after_completion: {
      type: 'redirect',
      redirect: {
        url: `${cleanOrigin}/checkout-success?session_id={CHECKOUT_SESSION_ID}&product=${encodeURIComponent(item.key)}`,
      },
    },
    metadata: {
      sentaientKey: item.key,
      credits: String(item.credits || 0),
      type: item.key === 'proPilotMonthly' ? 'pro_pilot' : item.key,
    },
  });

  const syncedItem = {
    ...item,
    stripeProductId: productId,
    stripePriceId: createdPrice.id,
    paymentLinkId: paymentLink.id,
    paymentLinkUrl: paymentLink.url,
    needsStripeSync: false,
    lastSyncedAt: new Date().toISOString(),
  };

  const nextCatalog = { ...catalog, [key]: syncedItem };
  saveCatalog(nextCatalog);
  return { item: syncedItem, catalog: nextCatalog };
}

export async function syncAllWithStripe(originUrl = 'https://sentaient.com', groupFilter = null) {
  const catalog = loadCatalog();
  const keys = Object.keys(catalog).filter((k) => !groupFilter || catalog[k].group === groupFilter);
  const results = [];
  for (const k of keys) {
    const { item } = await syncItemWithStripe(k, originUrl);
    results.push(item);
  }
  return { syncedCount: results.length, catalog: loadCatalog() };
}

export function buildCheckoutSessionPayload(params, catalogInput = null, originUrl = 'https://sentaient.com') {
  const catalog = catalogInput || loadCatalog();
  const cleanOrigin = (originUrl || 'https://sentaient.com').replace(/\/$/, '');
  const quantity = Math.max(1, Number(params.quantity) || 1);

  const item = params.productKey ? catalog[params.productKey] : null;
  const customAmount = params.amountDollars !== undefined && params.amountDollars !== null ? Number(params.amountDollars) : null;

  if (!item && (!customAmount || customAmount <= 0)) {
    throw new Error(`Unknown productKey "${params.productKey || ''}" and no valid amountDollars provided.`);
  }

  const effectiveMode =
    params.mode === 'subscription' || (!params.mode && item?.mode === 'subscription')
      ? 'subscription'
      : 'payment';
  const effectiveInterval =
    params.interval === 'year' || item?.interval === 'year' ? 'year' : 'month';
  const effectivePrice = customAmount && customAmount > 0 ? customAmount : Number(item.price);
  const effectiveCurrency = (params.currency || item?.currency || 'usd').toLowerCase();
  const effectiveName = params.name || item?.name || 'sentAIent Order';
  const effectiveDesc = params.description || item?.description || undefined;

  const canUseSyncedPriceId =
    Boolean(item?.stripePriceId) &&
    !item.needsStripeSync &&
    (!customAmount || Math.abs(customAmount - Number(item.price)) < 0.005) &&
    effectiveMode === item.mode;

  const lineItem = canUseSyncedPriceId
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

  const successPath = params.successPath || '/checkout-success';
  const cancelPath = params.cancelPath || '/pricing';
  const joinChar = successPath.includes('?') ? '&' : '?';

  const metadata = {
    productKey: params.productKey || 'custom_order',
    ...(item?.credits ? { credits: String(item.credits) } : {}),
    ...(params.productKey === 'proPilotMonthly' ? { type: 'pro_pilot', proPilot: 'true' } : {}),
    ...(params.productKey === 'aiCompanionMonthly' ? { type: 'ai_companion', isAiCompanionActive: 'true' } : {}),
    ...(params.metadata || {}),
  };

  const sessionPayload = {
    mode: effectiveMode,
    line_items: [lineItem],
    allow_promotion_codes: true,
    billing_address_collection: effectiveMode === 'subscription' ? 'required' : 'auto',
    success_url: `${cleanOrigin}${successPath}${joinChar}session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${cleanOrigin}${cancelPath}`,
    metadata,
  };

  if (params.clientReferenceId) {
    sessionPayload.client_reference_id = String(params.clientReferenceId);
  }
  if (params.customerEmail && params.customerEmail.includes('@')) {
    sessionPayload.customer_email = String(params.customerEmail).trim();
  }

  return sessionPayload;
}

export async function createCheckoutSession(params, originUrl = 'https://sentaient.com') {
  const catalog = loadCatalog();
  const item = params.productKey ? catalog[params.productKey] : null;
  const stripe = getStripeClient();

  if (!stripe) {
    // If a pre-synced Stripe Payment Link exists on the item, we can still redirect directly to it
    if (item?.paymentLinkUrl) {
      return {
        ok: true,
        url: item.paymentLinkUrl,
        sessionId: item.paymentLinkId || 'plink',
        via: 'payment_link',
      };
    }
    throw new Error(
      'Stripe API key not configured yet. Open Matrix -> Stripe Price & Link Studio and enter your Stripe Secret Key (sk_test_... or sk_live_...) to activate live checkout.'
    );
  }

  const payload = buildCheckoutSessionPayload(params, catalog, originUrl);
  const session = await stripe.checkout.sessions.create(payload);
  return {
    ok: true,
    url: session.url,
    sessionId: session.id,
    via: 'checkout_session',
  };
}

export async function verifyCheckoutSession(sessionId) {
  if (!sessionId || !sessionId.startsWith('cs_')) {
    throw new Error('Invalid Stripe session_id');
  }
  const stripe = getStripeClient();
  if (!stripe) {
    return { verified: false, reason: 'Stripe key not configured on server' };
  }
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ['line_items'],
  });
  const firstItem = session.line_items?.data?.[0];
  return {
    verified: true,
    id: session.id,
    status: session.status,
    paymentStatus: session.payment_status,
    amountTotalDollars: typeof session.amount_total === 'number' ? session.amount_total / 100 : null,
    currency: (session.currency || 'usd').toUpperCase(),
    customerEmail: session.customer_details?.email || session.customer_email || null,
    productName: firstItem?.description || session.metadata?.productKey || 'sentAIent Order',
    metadata: session.metadata || {},
  };
}
