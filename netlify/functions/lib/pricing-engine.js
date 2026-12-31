const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const Stripe = require('stripe');

const CATALOG_PATH = path.resolve(__dirname, '../../../matrix/server/stripe-catalog.json');
const PRICING_BUCKET = process.env.AUTOPILOT_SECRETS_BUCKET || 'autopilot-secrets';
const DEFAULT_MASTER_KEY_FALLBACK = 'sentaient-dev-pricing-key';

const CONSUMER_CHARM_APPS = new Set([
  'mindwave',
  'icebreaker',
  'elevate',
  'interstellar',
  'maya',
  'fantasyquant',
]);

const B2B_WHOLE_DOLLAR_APPS = new Set([
  'legaleagle',
  'autopilot',
  'matrix',
  'pyramid',
  'sphinx',
  'liquid',
  'contangoquant',
  'contango',
  'lightspeed',
  'sentaient',
]);

const FALLBACK_BASE_CATALOG = {
  aiReadinessAudit: { key: 'aiReadinessAudit', group: 'consulting', name: 'AI Readiness Audit', price: 997, currency: 'usd', mode: 'payment', interval: null, credits: 0 },
  aiImplementationStarter: { key: 'aiImplementationStarter', group: 'consulting', name: 'AI Implementation — Growth', price: 4997, currency: 'usd', mode: 'payment', interval: null, credits: 0 },
  aiImplementationPro: { key: 'aiImplementationPro', group: 'consulting', name: 'AI Implementation — Pro', price: 9997, currency: 'usd', mode: 'payment', interval: null, credits: 0 },
  aiImplementationMonthly: { key: 'aiImplementationMonthly', group: 'consulting', name: 'AI Implementation Retainer', price: 1497, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
  enterpriseMonthly: { key: 'enterpriseMonthly', group: 'consulting', name: 'Enterprise AI Partnership', price: 2997, currency: 'usd', mode: 'subscription', interval: 'month', credits: 0 },
  autopilot_starter: { key: 'autopilot_starter', group: 'apps', name: 'AutoPilot Starter — 1 Brand Workspace', price: 49, currency: 'usd', mode: 'subscription', interval: 'month', credits: 1500 },
  autopilot_pro: { key: 'autopilot_pro', group: 'apps', name: 'AutoPilot Pro — 5 Brand Workspaces', price: 149, currency: 'usd', mode: 'subscription', interval: 'month', credits: 5000 },
  autopilot_agency: { key: 'autopilot_agency', group: 'apps', name: 'AutoPilot Agency — Unlimited Client Brands', price: 399, currency: 'usd', mode: 'subscription', interval: 'month', credits: 15000 },
};

const BUNDLE_COMPONENT_MAP = {
  bundle_growth_duo: ['autopilot', 'maya'],
  bundle_devops_duo: ['matrix', 'lightspeed'],
  bundle_quant_duo: ['contango', 'liquid'],
  bundle_geospatial_duo: ['sphinx', 'legaleagle'],
  bundle_exec_duo: ['pyramid', 'legaleagle'],
  bundle_flow_duo: ['mindwave', 'elevate'],
  bundle_social_trio: ['icebreaker', 'maya', 'autopilot'],
  bundle_scifi_trio: ['interstellar', 'fantasyquant', 'mindwave'],
};

const PRICING_AI_MODELS = ['gemini-3-flash-preview', 'gemini-3.5-flash-lite'];

function sanitizeSegment(raw) {
  return String(raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
}

function getMasterSecret(masterSecret) {
  return String(
    masterSecret ||
    process.env.PRICING_ENCRYPTION_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.STRIPE_SECRET_KEY ||
    DEFAULT_MASTER_KEY_FALLBACK
  );
}

function deriveAesKey(masterSecret) {
  return crypto.createHash('sha256').update(getMasterSecret(masterSecret)).digest();
}

function encryptSecret(plaintext, masterSecret) {
  const clean = String(plaintext || '').trim();
  if (!clean) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveAesKey(masterSecret), iv);
  const encrypted = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    alg: 'aes-256-gcm',
    iv: iv.toString('base64'),
    tag: authTag.toString('base64'),
    ct: encrypted.toString('base64'),
  };
}

function decryptSecret(payload, masterSecret) {
  if (!payload || typeof payload !== 'object' || !payload.iv || !payload.tag || !payload.ct) {
    return null;
  }
  try {
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      deriveAesKey(masterSecret),
      Buffer.from(payload.iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(payload.tag, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(payload.ct, 'base64')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

function maskStripeKey(key) {
  const s = String(key || '').trim();
  if (!s) return null;
  const prefixMatch = s.match(/^(sk_live_|sk_test_|rk_live_|rk_test_|acct_)/);
  const prefix = prefixMatch ? prefixMatch[1] : s.slice(0, Math.min(4, s.length));
  const tail = s.slice(-4);
  return `${prefix}••••${tail}`;
}

function normalizeTenantId(rawTenant, auth = {}) {
  const requested = String(rawTenant || '').trim();
  const isAdmin = auth?.isAdmin === true;

  if (!requested || requested === 'sentaient') {
    if (!isAdmin) {
      if (!auth?.authenticated || !auth?.uid) {
        return { ok: false, statusCode: 401, error: 'Authentication required.' };
      }
      if (requested === 'sentaient') {
        return { ok: false, statusCode: 403, error: 'Admin access required to manage SentAIent pricing.' };
      }
      return { ok: true, tenantId: `client:${sanitizeSegment(auth.uid)}` };
    }
    return { ok: true, tenantId: 'sentaient' };
  }

  if (requested.startsWith('client:')) {
    if (!auth?.authenticated || !auth?.uid) {
      return { ok: false, statusCode: 401, error: 'Authentication required.' };
    }
    const ownTenant = `client:${sanitizeSegment(auth.uid)}`;
    if (!isAdmin && requested !== ownTenant) {
      return { ok: false, statusCode: 403, error: 'You may only access your own client pricing workspace.' };
    }
    return { ok: true, tenantId: `client:${sanitizeSegment(requested.slice('client:'.length))}` };
  }

  return { ok: false, statusCode: 400, error: 'Invalid tenantId.' };
}

function getSafeStateFilename(tenantId) {
  const safe = sanitizeSegment(tenantId === 'sentaient' ? 'sentaient' : tenantId);
  return `pricing-state-${safe}.json`;
}

function createEmptyTenantState(tenantId) {
  return {
    version: '1.0.0',
    tenantId,
    updatedAt: new Date().toISOString(),
    stripeConnection: {
      mode: tenantId === 'sentaient' ? 'platform_env' : 'unconnected',
      stripeAccountId: null,
      encryptedApiKey: null,
      keyMask: null,
      livemode: false,
      businessName: tenantId === 'sentaient' ? 'SentAIent' : null,
      connectedAt: null,
    },
    catalogOverrides: {},
    customSkus: {},
    promotions: [],
    experiments: [],
    auditLog: [],
  };
}

function loadBaseSentaientCatalog() {
  let raw = {};
  try {
    if (fs.existsSync(CATALOG_PATH)) {
      raw = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
    }
  } catch {
    raw = {};
  }
  const merged = { ...FALLBACK_BASE_CATALOG, ...raw };
  const out = {};
  for (const [k, v] of Object.entries(merged)) {
    if (!v || typeof v !== 'object') continue;
    out[k] = {
      ...v,
      key: v.key || k,
      currency: String(v.currency || 'usd').toLowerCase(),
      mode: v.mode === 'subscription' ? 'subscription' : 'payment',
      interval: v.mode === 'subscription' ? (v.interval === 'year' ? 'year' : 'month') : null,
      price: Number(v.price || 0),
      credits: Number(v.credits || 0),
      version: Number(v.version || 1),
    };
  }
  return out;
}

const memoryTenantStates = new Map();

async function storageGetJson(supabaseCfg, objectName) {
  if (!supabaseCfg?.enabled || !supabaseCfg.url || !supabaseCfg.key) return null;
  try {
    const res = await fetch(`${supabaseCfg.url}/storage/v1/object/${PRICING_BUCKET}/${objectName}`, {
      headers: {
        apikey: supabaseCfg.key,
        Authorization: `Bearer ${supabaseCfg.key}`,
      },
    });
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch {
    return null;
  }
}

async function storagePutJson(supabaseCfg, objectName, payload) {
  if (!supabaseCfg?.enabled || !supabaseCfg.url || !supabaseCfg.key) {
    return { ok: false, skipped: true };
  }
  try {
    const res = await fetch(`${supabaseCfg.url}/storage/v1/object/${PRICING_BUCKET}/${objectName}`, {
      method: 'POST',
      headers: {
        apikey: supabaseCfg.key,
        Authorization: `Bearer ${supabaseCfg.key}`,
        'Content-Type': 'application/json',
        'x-upsert': 'true',
      },
      body: JSON.stringify(payload, null, 2),
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}

async function loadTenantPricingState({ tenantId = 'sentaient', supabaseCfg = null } = {}) {
  const safeTenant = tenantId === 'sentaient' ? 'sentaient' : tenantId;
  const filename = getSafeStateFilename(safeTenant);
  const remote = await storageGetJson(supabaseCfg, filename);
  if (remote && typeof remote === 'object') {
    const normalized = {
      ...createEmptyTenantState(safeTenant),
      ...remote,
      tenantId: safeTenant,
      stripeConnection: {
        ...createEmptyTenantState(safeTenant).stripeConnection,
        ...(remote.stripeConnection || {}),
      },
      catalogOverrides: remote.catalogOverrides && typeof remote.catalogOverrides === 'object' ? remote.catalogOverrides : {},
      customSkus: remote.customSkus && typeof remote.customSkus === 'object' ? remote.customSkus : {},
      promotions: Array.isArray(remote.promotions) ? remote.promotions : [],
      experiments: Array.isArray(remote.experiments) ? remote.experiments : [],
      auditLog: Array.isArray(remote.auditLog) ? remote.auditLog : [],
    };
    memoryTenantStates.set(safeTenant, normalized);
    return normalized;
  }
  const cached = memoryTenantStates.get(safeTenant);
  if (cached) return structuredClone(cached);
  const fresh = createEmptyTenantState(safeTenant);
  memoryTenantStates.set(safeTenant, fresh);
  return structuredClone(fresh);
}

async function saveTenantPricingState({ tenantId = 'sentaient', state, supabaseCfg = null } = {}) {
  const safeTenant = tenantId === 'sentaient' ? 'sentaient' : tenantId;
  const next = {
    ...state,
    tenantId: safeTenant,
    updatedAt: new Date().toISOString(),
    auditLog: Array.isArray(state?.auditLog) ? state.auditLog.slice(0, 200) : [],
  };
  memoryTenantStates.set(safeTenant, structuredClone(next));
  const filename = getSafeStateFilename(safeTenant);
  const remoteRes = await storagePutJson(supabaseCfg, filename, next);
  return { ok: true, state: next, persistedRemote: Boolean(remoteRes?.ok) };
}

function resetMemoryStatesForTests() {
  memoryTenantStates.clear();
}

function resolveStripeClientForTenant({ tenantId = 'sentaient', tenantState = null, env = process.env, masterSecret = null } = {}) {
  const platformKey = String(env.STRIPE_SECRET_KEY || '').trim();
  const platformValid = /^sk_(test|live)_/.test(platformKey);

  if (tenantId === 'sentaient') {
    if (!platformValid) return { stripe: null, stripeOpts: {}, mode: 'unconfigured', livemode: false, keyMask: null };
    return {
      stripe: new Stripe(platformKey),
      stripeOpts: {},
      mode: 'platform_env',
      livemode: platformKey.startsWith('sk_live_'),
      keyMask: maskStripeKey(platformKey),
    };
  }

  const conn = tenantState?.stripeConnection || {};
  if (conn.mode === 'connect' && conn.stripeAccountId && /^acct_[a-zA-Z0-9]+$/.test(conn.stripeAccountId)) {
    if (!platformValid) {
      return { stripe: null, stripeOpts: { stripeAccount: conn.stripeAccountId }, mode: 'connect_missing_platform_key', livemode: Boolean(conn.livemode), keyMask: maskStripeKey(conn.stripeAccountId) };
    }
    return {
      stripe: new Stripe(platformKey),
      stripeOpts: { stripeAccount: conn.stripeAccountId },
      mode: 'connect',
      livemode: platformKey.startsWith('sk_live_'),
      keyMask: maskStripeKey(conn.stripeAccountId),
      stripeAccountId: conn.stripeAccountId,
    };
  }

  if (conn.mode === 'api_key' && conn.encryptedApiKey) {
    const decrypted = decryptSecret(conn.encryptedApiKey, masterSecret);
    if (decrypted && /^(sk|rk)_(test|live)_/.test(decrypted)) {
      return {
        stripe: new Stripe(decrypted),
        stripeOpts: {},
        mode: 'api_key',
        livemode: decrypted.includes('_live_'),
        keyMask: maskStripeKey(decrypted),
      };
    }
  }

  return { stripe: null, stripeOpts: {}, mode: 'unconnected', livemode: false, keyMask: null };
}

function buildEffectiveCatalog({ tenantId = 'sentaient', tenantState = null } = {}) {
  const base = tenantId === 'sentaient' ? loadBaseSentaientCatalog() : {};
  const overrides = tenantState?.catalogOverrides || {};
  const custom = tenantState?.customSkus || {};
  const experiments = Array.isArray(tenantState?.experiments) ? tenantState.experiments : [];
  const activeExpBySku = new Map();
  for (const exp of experiments) {
    if (exp && exp.status === 'active' && exp.skuKey) {
      activeExpBySku.set(exp.skuKey, exp.id);
    }
  }

  const out = {};
  const keys = new Set([...Object.keys(base), ...Object.keys(overrides), ...Object.keys(custom)]);
  for (const k of keys) {
    const b = base[k] || null;
    const c = custom[k] || null;
    const o = overrides[k] || null;
    const merged = { ...(b || {}), ...(c || {}), ...(o || {}) };
    if (!merged || (!merged.name && !merged.price)) continue;
    out[k] = {
      ...merged,
      key: k,
      price: Number(merged.price || 0),
      annualPrice: merged.annualPrice !== undefined && merged.annualPrice !== null ? Number(merged.annualPrice) : null,
      currency: String(merged.currency || 'usd').toLowerCase(),
      mode: merged.mode === 'subscription' ? 'subscription' : 'payment',
      interval: merged.mode === 'subscription' ? (merged.interval === 'year' ? 'year' : 'month') : null,
      credits: Number(merged.credits || 0),
      version: Number(merged.version || 1),
      activeExperimentId: activeExpBySku.get(k) || null,
      isCustom: Boolean(c && !b),
      hasOverride: Boolean(o),
    };
  }
  return out;
}

function inferAppIdFromSkuKey(skuKey = '', sku = {}) {
  if (sku?.appId) return String(sku.appId).toLowerCase().replace(/[^a-z0-9]/g, '');
  const k = String(skuKey || '').toLowerCase();
  if (k.startsWith('app_')) {
    const m = k.match(/^app_(.+?)_(pro|premium|enterprise|starter|free)$/);
    if (m) return m[1].replace(/[^a-z0-9]/g, '');
  }
  if (k.startsWith('autopilot_')) return 'autopilot';
  if (k.startsWith('sphinx_')) return 'sphinx';
  if (k.startsWith('mi_amor_')) return 'miamor';
  if (k.startsWith('bundle_')) return k;
  if (k.startsWith('stack_')) return k;
  if (sku?.group === 'consulting' || sku?.group === 'credits') return sku.group;
  return 'sentaient';
}

function isPromoActiveAt(promo, nowMs = Date.now()) {
  if (!promo || promo.status === 'archived' || promo.status === 'expired') return false;
  if (promo.active === false && !promo.startsAt) return false;
  const startsMs = promo.startsAt ? new Date(promo.startsAt).getTime() : null;
  const endsMs = promo.expiresAt ? new Date(promo.expiresAt).getTime() : null;
  if (startsMs && Number.isFinite(startsMs) && nowMs < startsMs) return false;
  if (endsMs && Number.isFinite(endsMs) && nowMs >= endsMs) return false;
  return Boolean(promo.active !== false);
}

function exportVerifiedAutopilotOffers({ tenantState = null, nowMs = Date.now() } = {}) {
  const promos = Array.isArray(tenantState?.promotions) ? tenantState.promotions : [];
  const activeOffers = [];
  for (const p of promos) {
    if (!p || p.syncToAutopilot === false) continue;
    if (!isPromoActiveAt(p, nowMs)) continue;
    const label = p.discountType === 'amount'
      ? `$${Number(p.amountOffDollars || 0).toFixed(2).replace(/\.00$/, '')} off with code ${p.code}`
      : `${Number(p.percentOff || 0)}% off with code ${p.code}`;
    activeOffers.push({
      id: p.id,
      code: p.code,
      label: p.title ? `${p.title}: ${label}` : label,
      type: 'promo_discount',
      active: true,
      startsAt: p.startsAt || null,
      endsAt: p.expiresAt || null,
      appliesToSkuKeys: Array.isArray(p.appliesToSkuKeys) ? p.appliesToSkuKeys : [],
      source: 'stripe_pricing_manager',
    });
  }
  return {
    version: '1.0.0',
    syncedAt: new Date(nowMs).toISOString(),
    tenantId: tenantState?.tenantId || 'sentaient',
    offers: activeOffers,
  };
}

async function syncPricingOffersToAutopilot({ tenantId = 'sentaient', tenantState = null, supabaseCfg = null, nowMs = Date.now() } = {}) {
  const doc = exportVerifiedAutopilotOffers({ tenantState, nowMs });
  if (tenantId === 'sentaient') {
    await storagePutJson(supabaseCfg, 'pricing-offers.json', doc);
  } else {
    await storagePutJson(supabaseCfg, `pricing-offers-${sanitizeSegment(tenantId)}.json`, doc);
  }
  return doc;
}

function appendAuditEntry(state, entry) {
  const list = Array.isArray(state.auditLog) ? state.auditLog : [];
  const full = {
    id: `aud_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    at: new Date().toISOString(),
    ...entry,
  };
  state.auditLog = [full, ...list].slice(0, 200);
  return full;
}

async function syncSkuToStripe({
  stripe,
  stripeOpts = {},
  skuKey,
  sku,
  tenantId = 'sentaient',
  prevSku = null,
  createPaymentLink = true,
  archivePreviousPrice = true,
  dryRun = false,
  actor = 'system',
  state = null,
} = {}) {
  if (!skuKey || !sku || !(Number(sku.price) > 0)) {
    throw new Error(`Invalid SKU or price for ${skuKey}.`);
  }
  const currency = String(sku.currency || 'usd').toLowerCase();
  const mode = sku.mode === 'subscription' ? 'subscription' : 'payment';
  const interval = mode === 'subscription' ? (sku.interval === 'year' ? 'year' : 'month') : null;
  const unitAmount = Math.round(Number(sku.price) * 100);
  const annualPrice = sku.annualPrice && Number(sku.annualPrice) > 0 ? Number(sku.annualPrice) : null;
  const appId = inferAppIdFromSkuKey(skuKey, sku);
  const nextVersion = Number(prevSku?.version || sku.version || 0) + (prevSku && Number(prevSku.price) !== Number(sku.price) ? 1 : prevSku ? 0 : 1);

  const priceChanged =
    !prevSku?.stripePriceId ||
    Math.abs(Number(prevSku.price || 0) - Number(sku.price)) >= 0.005 ||
    (prevSku.interval || null) !== interval ||
    String(prevSku.currency || 'usd').toLowerCase() !== currency ||
    prevSku.mode !== mode;

  if (dryRun || !stripe) {
    return {
      skuKey,
      dryRun: true,
      wouldCreateProduct: !sku.stripeProductId && !prevSku?.stripeProductId,
      wouldCreatePrice: priceChanged,
      wouldArchivePriceId: priceChanged && archivePreviousPrice ? (prevSku?.stripePriceId || null) : null,
      wouldCreateAnnualPrice: Boolean(mode === 'subscription' && annualPrice),
      wouldCreatePaymentLink: Boolean(createPaymentLink && (priceChanged || !prevSku?.paymentLinkUrl)),
      nextPrice: Number(sku.price),
      unitAmount,
      currency,
      mode,
      interval,
      version: Math.max(1, nextVersion),
    };
  }

  let productId = sku.stripeProductId || prevSku?.stripeProductId || null;
  if (productId) {
    try {
      await stripe.products.update(
        productId,
        {
          name: sku.name || skuKey,
          ...(sku.description ? { description: String(sku.description).slice(0, 500) } : {}),
          active: sku.active !== false,
          metadata: {
            catalogKey: skuKey,
            tenantId,
            appId,
            group: String(sku.group || 'custom'),
          },
        },
        stripeOpts
      );
    } catch {
      productId = null;
    }
  }

  if (!productId) {
    const listed = await stripe.products.list({ limit: 100, active: true }, stripeOpts);
    const match = (listed?.data || []).find(
      (p) => p?.metadata?.catalogKey === skuKey && (!p?.metadata?.tenantId || p.metadata.tenantId === tenantId)
    );
    if (match) {
      productId = match.id;
      await stripe.products.update(
        productId,
        {
          name: sku.name || skuKey,
          ...(sku.description ? { description: String(sku.description).slice(0, 500) } : {}),
          metadata: { catalogKey: skuKey, tenantId, appId, group: String(sku.group || 'custom') },
        },
        stripeOpts
      );
    } else {
      const created = await stripe.products.create(
        {
          name: sku.name || skuKey,
          ...(sku.description ? { description: String(sku.description).slice(0, 500) } : {}),
          metadata: { catalogKey: skuKey, tenantId, appId, group: String(sku.group || 'custom') },
        },
        stripeOpts
      );
      productId = created.id;
    }
  }

  let stripePriceId = prevSku?.stripePriceId || sku.stripePriceId || null;
  let archivedPriceId = null;
  if (priceChanged) {
    const pricePayload = {
      product: productId,
      unit_amount: unitAmount,
      currency,
      tax_behavior: sku.taxBehavior || 'exclusive',
      ...(mode === 'subscription' ? { recurring: { interval } } : {}),
      metadata: {
        catalogKey: skuKey,
        tenantId,
        appId,
        version: String(Math.max(1, nextVersion)),
      },
    };
    const newPrice = await stripe.prices.create(pricePayload, stripeOpts);
    const oldPriceId = stripePriceId;
    stripePriceId = newPrice.id;

    await stripe.products.update(productId, { default_price: stripePriceId }, stripeOpts);

    if (archivePreviousPrice && oldPriceId && oldPriceId !== stripePriceId) {
      try {
        await stripe.prices.update(oldPriceId, { active: false }, stripeOpts);
        archivedPriceId = oldPriceId;
      } catch {
        // Non-fatal
      }
    }
  }

  let annualStripePriceId = prevSku?.annualStripePriceId || sku.annualStripePriceId || null;
  const annualChanged =
    mode === 'subscription' &&
    annualPrice &&
    (!annualStripePriceId || Math.abs(Number(prevSku?.annualPrice || 0) - annualPrice) >= 0.005);
  if (annualChanged) {
    const prevAnnualId = annualStripePriceId;
    const annualObj = await stripe.prices.create(
      {
        product: productId,
        unit_amount: Math.round(annualPrice * 100),
        currency,
        tax_behavior: sku.taxBehavior || 'exclusive',
        recurring: { interval: 'year' },
        metadata: {
          catalogKey: skuKey,
          tenantId,
          appId,
          billingCycle: 'annual',
          version: String(Math.max(1, nextVersion)),
        },
      },
      stripeOpts
    );
    annualStripePriceId = annualObj.id;
    if (archivePreviousPrice && prevAnnualId && prevAnnualId !== annualStripePriceId) {
      try {
        await stripe.prices.update(prevAnnualId, { active: false }, stripeOpts);
      } catch {
        // non-fatal
      }
    }
  }

  let paymentLinkUrl = prevSku?.paymentLinkUrl || sku.paymentLinkUrl || null;
  let paymentLinkId = prevSku?.paymentLinkId || sku.paymentLinkId || null;
  if (createPaymentLink && stripePriceId && (priceChanged || !paymentLinkUrl)) {
    const linkObj = await stripe.paymentLinks.create(
      {
        line_items: [{ price: stripePriceId, quantity: 1 }],
        allow_promotion_codes: true,
        metadata: { catalogKey: skuKey, tenantId, appId },
      },
      stripeOpts
    );
    paymentLinkUrl = linkObj.url;
    paymentLinkId = linkObj.id;
  }

  const auditEntry = state
    ? appendAuditEntry(state, {
        actor,
        action: priceChanged ? (prevSku ? 'price_updated' : 'sku_created') : 'sku_metadata_synced',
        skuKey,
        prevPrice: prevSku ? Number(prevSku.price || 0) : null,
        nextPrice: Number(sku.price),
        prevStripePriceId: prevSku?.stripePriceId || null,
        nextStripePriceId: stripePriceId,
        archivedPriceId,
        prevPaymentLinkUrl: prevSku?.paymentLinkUrl || null,
        nextPaymentLinkUrl: paymentLinkUrl,
      })
    : null;

  return {
    skuKey,
    dryRun: false,
    synced: {
      ...sku,
      key: skuKey,
      appId,
      price: Number(sku.price),
      annualPrice,
      currency,
      mode,
      interval,
      stripeProductId: productId,
      stripePriceId,
      annualStripePriceId,
      paymentLinkUrl,
      paymentLinkId,
      version: Math.max(1, nextVersion),
      needsStripeSync: false,
      lastSyncedAt: new Date().toISOString(),
    },
    archivedPriceId,
    auditEntry,
  };
}

async function rollbackSkuPrice({ stripe, stripeOpts = {}, tenantState, skuKey, auditEntryId = null, actor = 'admin' } = {}) {
  const auditList = Array.isArray(tenantState?.auditLog) ? tenantState.auditLog : [];
  const targetAudit = auditEntryId
    ? auditList.find((a) => a.id === auditEntryId && a.skuKey === skuKey)
    : auditList.find((a) => a.skuKey === skuKey && a.prevStripePriceId && a.prevPrice !== null);

  if (!targetAudit || !targetAudit.prevStripePriceId) {
    throw new Error(`No rollback snapshot found for ${skuKey}.`);
  }

  const currentOverride = tenantState.catalogOverrides?.[skuKey] || tenantState.customSkus?.[skuKey] || {};
  const productId = currentOverride.stripeProductId || null;

  if (stripe) {
    await stripe.prices.update(targetAudit.prevStripePriceId, { active: true }, stripeOpts);
    if (productId) {
      await stripe.products.update(productId, { default_price: targetAudit.prevStripePriceId }, stripeOpts);
    }
    if (targetAudit.nextStripePriceId && targetAudit.nextStripePriceId !== targetAudit.prevStripePriceId) {
      try {
        await stripe.prices.update(targetAudit.nextStripePriceId, { active: false }, stripeOpts);
      } catch {
        // non-fatal
      }
    }
  }

  const restored = {
    ...currentOverride,
    price: Number(targetAudit.prevPrice),
    stripePriceId: targetAudit.prevStripePriceId,
    paymentLinkUrl: targetAudit.prevPaymentLinkUrl || currentOverride.paymentLinkUrl || null,
    version: Number(currentOverride.version || 1) + 1,
    rolledBackAt: new Date().toISOString(),
  };

  if (tenantState.customSkus?.[skuKey]) {
    tenantState.customSkus[skuKey] = { ...tenantState.customSkus[skuKey], ...restored };
  }
  tenantState.catalogOverrides[skuKey] = restored;

  const entry = appendAuditEntry(tenantState, {
    actor,
    action: 'price_rolled_back',
    skuKey,
    prevPrice: targetAudit.nextPrice,
    nextPrice: Number(targetAudit.prevPrice),
    prevStripePriceId: targetAudit.nextStripePriceId,
    nextStripePriceId: targetAudit.prevStripePriceId,
    rolledBackFromAuditId: targetAudit.id,
  });

  return { skuKey, restored, auditEntry: entry };
}

async function createOrUpdatePromotion({ stripe, stripeOpts = {}, tenantId = 'sentaient', promoInput = {}, nowMs = Date.now(), dryRun = false } = {}) {
  const code = String(promoInput.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    throw new Error('Promo code must be 3-32 alphanumeric characters.');
  }
  const discountType = promoInput.discountType === 'amount' ? 'amount' : 'percent';
  const percentOff = discountType === 'percent' ? Number(promoInput.percentOff) : null;
  const amountOffDollars = discountType === 'amount' ? Number(promoInput.amountOffDollars) : null;

  if (discountType === 'percent' && (!Number.isFinite(percentOff) || percentOff < 1 || percentOff > 95)) {
    throw new Error('percentOff must be between 1 and 95.');
  }
  if (discountType === 'amount' && (!Number.isFinite(amountOffDollars) || amountOffDollars < 0.5)) {
    throw new Error('amountOffDollars must be at least 0.50.');
  }

  const duration = ['once', 'repeating', 'forever'].includes(promoInput.duration) ? promoInput.duration : 'once';
  const durationInMonths = duration === 'repeating' ? Math.max(1, Math.min(36, Math.round(Number(promoInput.durationInMonths || 3)))) : null;
  const maxRedemptions = promoInput.maxRedemptions ? Math.max(1, Math.round(Number(promoInput.maxRedemptions))) : null;
  const startsAt = promoInput.startsAt ? new Date(promoInput.startsAt).toISOString() : null;
  const expiresAt = promoInput.expiresAt ? new Date(promoInput.expiresAt).toISOString() : null;
  const currency = String(promoInput.currency || 'usd').toLowerCase();
  const minimumAmountDollars = promoInput.minimumAmountDollars ? Number(promoInput.minimumAmountDollars) : null;
  const firstTimeOnly = Boolean(promoInput.firstTimeOnly);
  const syncToAutopilot = promoInput.syncToAutopilot !== false;
  const appliesToSkuKeys = Array.isArray(promoInput.appliesToSkuKeys) ? promoInput.appliesToSkuKeys.filter(Boolean) : [];

  const inWindow = isPromoActiveAt({ active: promoInput.active !== false, startsAt, expiresAt }, nowMs);
  const status = expiresAt && new Date(expiresAt).getTime() <= nowMs
    ? 'expired'
    : startsAt && new Date(startsAt).getTime() > nowMs
      ? 'scheduled'
      : promoInput.active === false
        ? 'paused'
        : 'active';

  let stripeCouponId = promoInput.stripeCouponId || null;
  let stripePromotionCodeId = promoInput.stripePromotionCodeId || null;

  if (stripe && !dryRun) {
    if (!stripeCouponId) {
      const couponPayload = {
        name: String(promoInput.title || `${code} Promo`).slice(0, 40),
        duration,
        ...(duration === 'repeating' && durationInMonths ? { duration_in_months: durationInMonths } : {}),
        ...(discountType === 'percent'
          ? { percent_off: percentOff }
          : { amount_off: Math.round(amountOffDollars * 100), currency }),
        ...(maxRedemptions ? { max_redemptions: maxRedemptions } : {}),
        metadata: { tenantId, code, appliesTo: appliesToSkuKeys.join(',').slice(0, 400) },
      };
      const coupon = await stripe.coupons.create(couponPayload, stripeOpts);
      stripeCouponId = coupon.id;
    }

    if (!stripePromotionCodeId) {
      const restrictions = {};
      if (firstTimeOnly) restrictions.first_time_transaction = true;
      if (minimumAmountDollars && minimumAmountDollars > 0) {
        restrictions.minimum_amount = Math.round(minimumAmountDollars * 100);
        restrictions.minimum_amount_currency = currency;
      }
      const pcPayload = {
        coupon: stripeCouponId,
        code,
        active: inWindow,
        ...(maxRedemptions ? { max_redemptions: maxRedemptions } : {}),
        ...(expiresAt ? { expires_at: Math.floor(new Date(expiresAt).getTime() / 1000) } : {}),
        ...(Object.keys(restrictions).length > 0 ? { restrictions } : {}),
        metadata: { tenantId, title: String(promoInput.title || code).slice(0, 120) },
      };
      const pc = await stripe.promotionCodes.create(pcPayload, stripeOpts);
      stripePromotionCodeId = pc.id;
    } else if (typeof promoInput.active === 'boolean') {
      await stripe.promotionCodes.update(stripePromotionCodeId, { active: inWindow }, stripeOpts);
    }
  }

  return {
    id: promoInput.id || `promo_${code.toLowerCase()}_${Date.now()}`,
    code,
    title: String(promoInput.title || code).trim(),
    discountType,
    percentOff,
    amountOffDollars,
    currency,
    duration,
    durationInMonths,
    maxRedemptions,
    startsAt,
    expiresAt,
    appliesToSkuKeys,
    firstTimeOnly,
    minimumAmountDollars,
    syncToAutopilot,
    active: inWindow,
    status,
    stripeCouponId,
    stripePromotionCodeId,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

async function reconcileScheduledPromotions({ stripe = null, stripeOpts = {}, tenantState, nowMs = Date.now() } = {}) {
  const promos = Array.isArray(tenantState?.promotions) ? tenantState.promotions : [];
  const changes = [];
  for (const p of promos) {
    if (!p || p.status === 'archived') continue;
    const startsMs = p.startsAt ? new Date(p.startsAt).getTime() : null;
    const endsMs = p.expiresAt ? new Date(p.expiresAt).getTime() : null;

    let shouldActive = p.active;
    let nextStatus = p.status;

    if (endsMs && Number.isFinite(endsMs) && nowMs >= endsMs) {
      shouldActive = false;
      nextStatus = 'expired';
    } else if (startsMs && Number.isFinite(startsMs) && nowMs < startsMs) {
      shouldActive = false;
      nextStatus = 'scheduled';
    } else if (p.status === 'scheduled' && (!startsMs || nowMs >= startsMs)) {
      shouldActive = true;
      nextStatus = 'active';
    }

    if (shouldActive !== p.active || nextStatus !== p.status) {
      if (stripe && p.stripePromotionCodeId) {
        try {
          await stripe.promotionCodes.update(p.stripePromotionCodeId, { active: shouldActive }, stripeOpts);
        } catch {
          // non-fatal during reconciliation
        }
      }
      const prevStatus = p.status;
      p.active = shouldActive;
      p.status = nextStatus;
      p.updatedAt = new Date(nowMs).toISOString();
      changes.push({ code: p.code, fromStatus: prevStatus, toStatus: nextStatus, active: shouldActive });
    }
  }
  return { changes, promotions: promos };
}

function normalCdf(z) {
  const absZ = Math.abs(z);
  const t = 1 / (1 + 0.2316419 * absZ);
  const d = 0.3989422804014327 * Math.exp((-absZ * absZ) / 2);
  const prob = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - prob : prob;
}

function assignExperimentVariant(experiment, visitorKey = '') {
  if (!experiment || experiment.status !== 'active') return 'control';
  const split = Math.max(1, Math.min(99, Number(experiment.trafficSplit ?? 50)));
  const seed = `${experiment.id || experiment.skuKey}:${String(visitorKey || 'anon')}`;
  const hash = crypto.createHash('sha256').update(seed).digest();
  const bucket = hash.readUInt32BE(0) % 100;
  return bucket < split ? 'variant' : 'control';
}

function computeExperimentStats({
  controlViews = 0,
  controlConversions = 0,
  controlRevenueCents = 0,
  variantViews = 0,
  variantConversions = 0,
  variantRevenueCents = 0,
} = {}) {
  const cv = Math.max(0, Number(controlViews || 0));
  const cc = Math.max(0, Number(controlConversions || 0));
  const cr = Math.max(0, Number(controlRevenueCents || 0));
  const vv = Math.max(0, Number(variantViews || 0));
  const vc = Math.max(0, Number(variantConversions || 0));
  const vr = Math.max(0, Number(variantRevenueCents || 0));

  const controlCr = cv > 0 ? cc / cv : 0;
  const variantCr = vv > 0 ? vc / vv : 0;
  const controlRpvCents = cv > 0 ? cr / cv : 0;
  const variantRpvCents = vv > 0 ? vr / vv : 0;

  const crLiftPct = controlCr > 0 ? ((variantCr - controlCr) / controlCr) * 100 : 0;
  const rpvLiftPct = controlRpvCents > 0 ? ((variantRpvCents - controlRpvCents) / controlRpvCents) * 100 : 0;

  let zScore = 0;
  let pValue = 1;
  if (cv >= 10 && vv >= 10) {
    const pooled = (cc + vc) / (cv + vv);
    const se = Math.sqrt(pooled * (1 - pooled) * (1 / cv + 1 / vv));
    if (se > 0) {
      zScore = (variantCr - controlCr) / se;
      pValue = Math.max(0, Math.min(1, 2 * (1 - normalCdf(Math.abs(zScore)))));
    }
  }
  const confidencePct = Math.round((1 - pValue) * 1000) / 10;

  let recommendedWinner = 'inconclusive';
  if (confidencePct >= 90 && cv >= 30 && vv >= 30) {
    if (variantRpvCents > controlRpvCents) recommendedWinner = 'variant';
    else if (controlRpvCents > variantRpvCents) recommendedWinner = 'control';
  } else if (confidencePct >= 95) {
    recommendedWinner = variantCr >= controlCr ? 'variant' : 'control';
  }

  return {
    controlCr: Math.round(controlCr * 10000) / 100,
    variantCr: Math.round(variantCr * 10000) / 100,
    controlRpvCents: Math.round(controlRpvCents),
    variantRpvCents: Math.round(variantRpvCents),
    crLiftPct: Math.round(crLiftPct * 10) / 10,
    rpvLiftPct: Math.round(rpvLiftPct * 10) / 10,
    zScore: Math.round(zScore * 100) / 100,
    pValue: Math.round(pValue * 10000) / 10000,
    confidencePct,
    recommendedWinner,
  };
}

async function createPriceExperiment({ stripe = null, stripeOpts = {}, tenantId = 'sentaient', tenantState, input = {}, actor = 'admin' } = {}) {
  const catalog = buildEffectiveCatalog({ tenantId, tenantState });
  const skuKey = String(input.skuKey || '').trim();
  const sku = catalog[skuKey];
  if (!sku) throw new Error(`Unknown SKU '${skuKey}' for experiment.`);
  const variantPrice = Number(input.variantPrice);
  if (!Number.isFinite(variantPrice) || variantPrice <= 0) {
    throw new Error('variantPrice must be a positive number.');
  }
  const controlPrice = Number(input.controlPrice || sku.price);
  if (Math.abs(controlPrice - variantPrice) < 0.01) {
    throw new Error('variantPrice must differ from controlPrice.');
  }
  const trafficSplit = Math.max(10, Math.min(90, Math.round(Number(input.trafficSplit || 50))));

  let variantStripePriceId = null;
  if (stripe && sku.stripeProductId) {
    const vp = await stripe.prices.create(
      {
        product: sku.stripeProductId,
        unit_amount: Math.round(variantPrice * 100),
        currency: sku.currency || 'usd',
        tax_behavior: sku.taxBehavior || 'exclusive',
        ...(sku.mode === 'subscription' ? { recurring: { interval: sku.interval || 'month' } } : {}),
        metadata: { catalogKey: skuKey, tenantId, experimentRole: 'variant' },
      },
      stripeOpts
    );
    variantStripePriceId = vp.id;
  }

  const exp = {
    id: `exp_${skuKey}_${Date.now()}`,
    skuKey,
    name: String(input.name || `${sku.name}: $${controlPrice} vs $${variantPrice}`).slice(0, 120),
    status: 'active',
    trafficSplit,
    controlPrice,
    variantPrice,
    controlStripePriceId: sku.stripePriceId || null,
    variantStripePriceId,
    metrics: {
      controlViews: 0,
      controlConversions: 0,
      controlRevenueCents: 0,
      variantViews: 0,
      variantConversions: 0,
      variantRevenueCents: 0,
    },
    createdAt: new Date().toISOString(),
    winner: null,
    createdBy: actor,
  };

  tenantState.experiments = [exp, ...(tenantState.experiments || []).filter((e) => !(e.skuKey === skuKey && e.status === 'active'))];
  appendAuditEntry(tenantState, {
    actor,
    action: 'experiment_created',
    skuKey,
    prevPrice: controlPrice,
    nextPrice: variantPrice,
    experimentId: exp.id,
  });
  return exp;
}

async function promoteExperimentWinner({ stripe = null, stripeOpts = {}, tenantId = 'sentaient', tenantState, experimentId, winner = 'variant', actor = 'admin' } = {}) {
  const exp = (tenantState?.experiments || []).find((e) => e.id === experimentId);
  if (!exp) throw new Error(`Experiment '${experimentId}' not found.`);
  const chosen = winner === 'control' ? 'control' : 'variant';
  const winningPrice = chosen === 'variant' ? Number(exp.variantPrice) : Number(exp.controlPrice);
  const winningPriceId = chosen === 'variant' ? exp.variantStripePriceId : exp.controlStripePriceId;
  const losingPriceId = chosen === 'variant' ? exp.controlStripePriceId : exp.variantStripePriceId;

  const catalog = buildEffectiveCatalog({ tenantId, tenantState });
  const sku = catalog[exp.skuKey] || {};
  const productId = sku.stripeProductId || null;

  if (stripe && winningPriceId) {
    if (productId) {
      await stripe.products.update(productId, { default_price: winningPriceId }, stripeOpts);
    }
    if (losingPriceId && losingPriceId !== winningPriceId) {
      try {
        await stripe.prices.update(losingPriceId, { active: false }, stripeOpts);
      } catch {
        // non-fatal
      }
    }
  }

  tenantState.catalogOverrides[exp.skuKey] = {
    ...(tenantState.catalogOverrides[exp.skuKey] || {}),
    price: winningPrice,
    ...(winningPriceId ? { stripePriceId: winningPriceId } : {}),
    version: Number(sku.version || 1) + 1,
    lastPromotedExperimentId: exp.id,
  };
  if (tenantState.customSkus?.[exp.skuKey]) {
    tenantState.customSkus[exp.skuKey] = {
      ...tenantState.customSkus[exp.skuKey],
      price: winningPrice,
      ...(winningPriceId ? { stripePriceId: winningPriceId } : {}),
    };
  }

  exp.status = 'completed';
  exp.winner = chosen;
  exp.completedAt = new Date().toISOString();

  appendAuditEntry(tenantState, {
    actor,
    action: 'experiment_winner_promoted',
    skuKey: exp.skuKey,
    prevPrice: exp.controlPrice,
    nextPrice: winningPrice,
    prevStripePriceId: exp.controlStripePriceId,
    nextStripePriceId: winningPriceId,
    experimentId: exp.id,
    winner: chosen,
  });

  return { experiment: exp, winner: chosen, winningPrice, winningPriceId };
}

function calibratePsychologicalPrice(price, appId) {
  const num = Number(price || 0);
  if (num <= 0) return num;
  if (CONSUMER_CHARM_APPS.has(appId)) {
    const rounded = Math.max(4, Math.round(num));
    return Number((rounded - 0.01).toFixed(2));
  }
  if (B2B_WHOLE_DOLLAR_APPS.has(appId)) {
    return Math.round(num);
  }
  return Number(num.toFixed(2));
}

function computeOptimalPricingStrategy({ catalog = {}, conversionMetrics = {}, scopeBrand = null } = {}) {
  const filterApp = scopeBrand ? String(scopeBrand).toLowerCase().replace(/[^a-z0-9]/g, '') : null;
  const recommendations = [];
  const tiersByApp = {};

  for (const [key, sku] of Object.entries(catalog)) {
    if (!sku || !(Number(sku.price) > 0)) continue;
    const appId = inferAppIdFromSkuKey(key, sku);
    if (filterApp && appId !== filterApp && key !== filterApp) continue;

    if (sku.mode === 'subscription' && sku.interval === 'month' && !key.startsWith('bundle_') && !key.startsWith('stack_') && sku.group !== 'consulting' && sku.group !== 'credits') {
      if (!sku.annualPrice) {
        const recAnnual = Math.round(Number(sku.price) * 10);
        recommendations.push({
          id: `rec_annual_${key}`,
          appId,
          skuKey: key,
          category: 'annual_billing',
          severity: 'high',
          title: `Add Annual Plan (2 Months Free) for ${sku.name}`,
          rationale: `Monthly-only billing leaks churn revenue. Offering $${recAnnual}/yr (~16.7% savings vs $${(Number(sku.price) * 12).toFixed(0)}/yr) typically lifts customer LTV by 22–28%.`,
          currentPrice: Number(sku.price),
          recommendedPrice: Number(sku.price),
          recommendedAnnualPrice: recAnnual,
          projectedMrrLiftPct: 18,
          actionPayload: { type: 'upsert_sku', skuKey: key, patch: { annualPrice: recAnnual } },
        });
      }

      if (CONSUMER_CHARM_APPS.has(appId) && Math.abs(Number(sku.price) - Math.floor(Number(sku.price))) < 0.05 && Number(sku.price) < 60) {
        const charm = calibratePsychologicalPrice(sku.price, appId);
        recommendations.push({
          id: `rec_charm_${key}`,
          appId,
          skuKey: key,
          category: 'psychological_pricing',
          severity: 'medium',
          title: `Test Charm Ending ($${charm}) on ${sku.name}`,
          rationale: `Consumer/creator apps typically convert 6–11% better with .99 charm endings rather than whole-dollar pricing.`,
          currentPrice: Number(sku.price),
          recommendedPrice: charm,
          projectedMrrLiftPct: 7,
          actionPayload: { type: 'create_experiment', skuKey: key, variantPrice: charm, name: `Charm Test: ${sku.name}` },
        });
      }
      if (B2B_WHOLE_DOLLAR_APPS.has(appId) && Math.abs(Number(sku.price) - Math.round(Number(sku.price))) > 0.004) {
        const whole = calibratePsychologicalPrice(sku.price, appId);
        recommendations.push({
          id: `rec_b2b_${key}`,
          appId,
          skuKey: key,
          category: 'psychological_pricing',
          severity: 'low',
          title: `Snap B2B Price to Whole Dollar ($${whole}) on ${sku.name}`,
          rationale: `B2B and enterprise buyers read crisp whole-dollar prices as higher quality and institutional grade.`,
          currentPrice: Number(sku.price),
          recommendedPrice: whole,
          projectedMrrLiftPct: 4,
          actionPayload: { type: 'upsert_sku', skuKey: key, patch: { price: whole } },
        });
      }
    }

    const m = key.match(/^app_(.+?)_(pro|premium|enterprise)$/);
    if (m) {
      const aId = m[1].replace(/[^a-z0-9]/g, '');
      tiersByApp[aId] = tiersByApp[aId] || {};
      tiersByApp[aId][m[2]] = { key, ...sku };
    }
  }

  for (const [appId, tiers] of Object.entries(tiersByApp)) {
    const pro = tiers.pro;
    const prem = tiers.premium;
    const ent = tiers.enterprise;
    if (pro && prem) {
      const ratio = Number(prem.price) / Number(pro.price);
      if (ratio < 2.0) {
        const recPrem = calibratePsychologicalPrice(Number(pro.price) * 2.5, appId);
        recommendations.push({
          id: `rec_ladder_prem_up_${appId}`,
          appId,
          skuKey: prem.key,
          category: 'tier_ladder',
          severity: 'high',
          title: `Expand ${appId} Premium Anchor (${ratio.toFixed(2)}× → 2.5× Pro)`,
          rationale: `Premium ($${prem.price}) sits too close to Pro ($${pro.price}). Widening to $${recPrem}/mo creates proper Good-Better-Best anchoring.`,
          currentPrice: Number(prem.price),
          recommendedPrice: recPrem,
          projectedMrrLiftPct: 14,
          actionPayload: { type: 'upsert_sku', skuKey: prem.key, patch: { price: recPrem } },
        });
      } else if (ratio > 3.5) {
        const recPrem = calibratePsychologicalPrice(Number(pro.price) * 2.6, appId);
        recommendations.push({
          id: `rec_ladder_prem_down_${appId}`,
          appId,
          skuKey: prem.key,
          category: 'tier_ladder',
          severity: 'medium',
          title: `Close ${appId} Pro→Premium Cliff (${ratio.toFixed(2)}×)`,
          rationale: `Jump from $${pro.price} to $${prem.price} exceeds 3.5× and slows upgrades. Testing $${recPrem}/mo reduces upgrade friction.`,
          currentPrice: Number(prem.price),
          recommendedPrice: recPrem,
          projectedMrrLiftPct: 10,
          actionPayload: { type: 'create_experiment', skuKey: prem.key, variantPrice: recPrem, name: `Ladder Test: ${prem.name}` },
        });
      }
    }
    if (prem && ent) {
      const entRatio = Number(ent.price) / Number(prem.price);
      if (entRatio < 2.2) {
        const recEnt = calibratePsychologicalPrice(Number(prem.price) * 2.8, appId);
        recommendations.push({
          id: `rec_ladder_ent_${appId}`,
          appId,
          skuKey: ent.key,
          category: 'tier_ladder',
          severity: 'medium',
          title: `Lift ${appId} Enterprise Price (${entRatio.toFixed(2)}× → 2.8× Premium)`,
          rationale: `Enterprise tier ($${ent.price}) underprices dedicated SLAs and multi-seat value vs Premium ($${prem.price}).`,
          currentPrice: Number(ent.price),
          recommendedPrice: recEnt,
          projectedMrrLiftPct: 12,
          actionPayload: { type: 'upsert_sku', skuKey: ent.key, patch: { price: recEnt } },
        });
      }
    }
  }

  for (const [bundleKey, componentApps] of Object.entries(BUNDLE_COMPONENT_MAP)) {
    const bundleSku = catalog[bundleKey];
    if (!bundleSku) continue;
    if (filterApp && !componentApps.includes(filterApp) && bundleKey !== filterApp) continue;
    const sumStandalone = componentApps.reduce((acc, aId) => {
      const match = tiersByApp[aId]?.pro;
      return acc + (match ? Number(match.price) : 0);
    }, 0);
    if (sumStandalone > 0) {
      const discountPct = ((sumStandalone - Number(bundleSku.price)) / sumStandalone) * 100;
      if (discountPct > 45) {
        const recPrice = Math.round(sumStandalone * 0.72);
        recommendations.push({
          id: `rec_bundle_arb_${bundleKey}`,
          appId: bundleKey,
          skuKey: bundleKey,
          category: 'bundle_arbitrage',
          severity: 'high',
          title: `Tighten Excessive Bundle Discount on ${bundleSku.name} (${discountPct.toFixed(0)}% off)`,
          rationale: `Standalone Pro sum is $${sumStandalone.toFixed(2)}/mo; bundle at $${bundleSku.price}/mo discounts ${discountPct.toFixed(0)}% and cannibalizes single-app ARPU. Target 25–35% off ($${recPrice}/mo).`,
          currentPrice: Number(bundleSku.price),
          recommendedPrice: recPrice,
          projectedMrrLiftPct: 16,
          actionPayload: { type: 'upsert_sku', skuKey: bundleKey, patch: { price: recPrice } },
        });
      } else if (discountPct < 15) {
        const recPrice = Math.round(sumStandalone * 0.75);
        recommendations.push({
          id: `rec_bundle_val_${bundleKey}`,
          appId: bundleKey,
          skuKey: bundleKey,
          category: 'bundle_arbitrage',
          severity: 'medium',
          title: `Strengthen Bundle Incentive on ${bundleSku.name} (${discountPct.toFixed(0)}% off)`,
          rationale: `Bundles below 15% savings rarely drive multi-app expansion. Pricing at $${recPrice}/mo (~25% off $${sumStandalone.toFixed(2)}) accelerates suite upgrades.`,
          currentPrice: Number(bundleSku.price),
          recommendedPrice: recPrice,
          projectedMrrLiftPct: 9,
          actionPayload: { type: 'upsert_sku', skuKey: bundleKey, patch: { price: recPrice } },
        });
      }
    }
  }

  for (const [skuKey, met] of Object.entries(conversionMetrics || {})) {
    const sku = catalog[skuKey];
    if (!sku || !met || !(Number(met.views) >= 50)) continue;
    const cr = Number(met.conversions || 0) / Number(met.views);
    if (cr < 0.015) {
      const lowerPrice = calibratePsychologicalPrice(Number(sku.price) * 0.85, inferAppIdFromSkuKey(skuKey, sku));
      recommendations.push({
        id: `rec_elastic_down_${skuKey}`,
        appId: inferAppIdFromSkuKey(skuKey, sku),
        skuKey,
        category: 'elasticity_test',
        severity: 'high',
        title: `Test -15% Price ($${lowerPrice}) on Low-Converting ${sku.name}`,
        rationale: `Conversion rate is ${(cr * 100).toFixed(2)}% across ${met.views} checkout views. A controlled A/B test at $${lowerPrice} can lift revenue per visitor.`,
        currentPrice: Number(sku.price),
        recommendedPrice: lowerPrice,
        projectedMrrLiftPct: 11,
        actionPayload: { type: 'create_experiment', skuKey, variantPrice: lowerPrice, name: `Elasticity -15%: ${sku.name}` },
      });
    } else if (cr > 0.08) {
      const higherPrice = calibratePsychologicalPrice(Number(sku.price) * 1.2, inferAppIdFromSkuKey(skuKey, sku));
      recommendations.push({
        id: `rec_elastic_up_${skuKey}`,
        appId: inferAppIdFromSkuKey(skuKey, sku),
        skuKey,
        category: 'elasticity_test',
        severity: 'high',
        title: `Test +20% Price ($${higherPrice}) on High-Converting ${sku.name}`,
        rationale: `Strong ${(cr * 100).toFixed(2)}% conversion across ${met.views} views signals untapped pricing power.`,
        currentPrice: Number(sku.price),
        recommendedPrice: higherPrice,
        projectedMrrLiftPct: 17,
        actionPayload: { type: 'create_experiment', skuKey, variantPrice: higherPrice, name: `Elasticity +20%: ${sku.name}` },
      });
    }
  }

  const highCount = recommendations.filter((r) => r.severity === 'high').length;
  const medCount = recommendations.filter((r) => r.severity === 'medium').length;
  const healthScore = Math.max(25, Math.min(100, 100 - highCount * 6 - medCount * 3));

  const severityOrder = { high: 0, medium: 1, low: 2 };
  recommendations.sort((a, b) => (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3) || (b.projectedMrrLiftPct || 0) - (a.projectedMrrLiftPct || 0));

  return {
    healthScore,
    summary: {
      totalSkusAnalyzed: filterApp
        ? Object.keys(catalog).filter((k) => inferAppIdFromSkuKey(k, catalog[k]) === filterApp || k === filterApp).length
        : Object.keys(catalog).length,
      recommendationCount: recommendations.length,
      highPriorityCount: highCount,
      annualMissingCount: recommendations.filter((r) => r.category === 'annual_billing').length,
      bundleIssueCount: recommendations.filter((r) => r.category === 'bundle_arbitrage').length,
      ladderIssueCount: recommendations.filter((r) => r.category === 'tier_ladder').length,
    },
    recommendations: recommendations.slice(0, 40),
  };
}

async function generateAiPricingRecommendations({ deterministicReport, catalogSlice = {}, brandMeta = null, geminiApiKey = process.env.GEMINI_API_KEY } = {}) {
  const key = String(geminiApiKey || '').trim();
  if (!key) return { ...deterministicReport, aiAdvisor: null };

  const prompt = `You are a Principal SaaS Monetization & Pricing Strategist.
Review this pricing catalog summary and deterministic audit for ${brandMeta?.name || 'SentAIent'} and return concise, high-impact strategic recommendations (packaging upgrades, launch promo ideas, annual anchoring copy).

AUDIT SUMMARY: ${JSON.stringify(deterministicReport.summary)}
TOP DETERMINISTIC FINDINGS: ${JSON.stringify((deterministicReport.recommendations || []).slice(0, 8))}
CATALOG SAMPLE: ${JSON.stringify(Object.entries(catalogSlice).slice(0, 15).map(([k, v]) => ({ key: k, name: v.name, price: v.price, mode: v.mode, annualPrice: v.annualPrice })))}

Return ONLY valid JSON:
{"executiveSummary":"","topMoves":[{"title":"","rationale":"","promoCodeIdea":"","expectedImpact":""}]}`;

  for (const model of PRICING_AI_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort('pricing_ai_timeout'), 18000);
    try {
      const genConfig = {
        responseMimeType: 'application/json',
        temperature: 0.3,
        ...(!/lite/i.test(model) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      };
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: genConfig,
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      return { ...deterministicReport, aiAdvisor: { model, ...parsed } };
    } catch {
      continue;
    } finally {
      clearTimeout(timer);
    }
  }
  return { ...deterministicReport, aiAdvisor: null };
}

module.exports = {
  normalizeTenantId,
  encryptSecret,
  decryptSecret,
  maskStripeKey,
  createEmptyTenantState,
  loadBaseSentaientCatalog,
  loadTenantPricingState,
  saveTenantPricingState,
  resetMemoryStatesForTests,
  resolveStripeClientForTenant,
  buildEffectiveCatalog,
  inferAppIdFromSkuKey,
  isPromoActiveAt,
  exportVerifiedAutopilotOffers,
  syncPricingOffersToAutopilot,
  syncSkuToStripe,
  rollbackSkuPrice,
  createOrUpdatePromotion,
  reconcileScheduledPromotions,
  assignExperimentVariant,
  computeExperimentStats,
  createPriceExperiment,
  promoteExperimentWinner,
  calibratePsychologicalPrice,
  computeOptimalPricingStrategy,
  generateAiPricingRecommendations,
};
