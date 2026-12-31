/**
 * Netlify Serverless Function: Multi-Tenant Stripe Pricing & Revenue Management API
 * Manages SentAIent's full catalog AND isolated external client Stripe accounts
 * (via Stripe Connect or AES-256-GCM encrypted Restricted API keys).
 */
const Stripe = require('stripe');
const {
  checkDistributedRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
  verifyBearerAuth,
} = require('./_security');
const {
  normalizeTenantId,
  encryptSecret,
  maskStripeKey,
  loadTenantPricingState,
  saveTenantPricingState,
  resolveStripeClientForTenant,
  buildEffectiveCatalog,
  exportVerifiedAutopilotOffers,
  syncPricingOffersToAutopilot,
  syncSkuToStripe,
  rollbackSkuPrice,
  createOrUpdatePromotion,
  reconcileScheduledPromotions,
  computeExperimentStats,
  createPriceExperiment,
  promoteExperimentWinner,
  computeOptimalPricingStrategy,
  generateAiPricingRecommendations,
} = require('./lib/pricing-engine');

function sanitizeConnectionForClient(conn = {}, resolved = {}) {
  return {
    mode: resolved.mode || conn.mode || 'unconnected',
    connected: Boolean(resolved.stripe),
    livemode: Boolean(resolved.livemode || conn.livemode),
    keyMask: resolved.keyMask || conn.keyMask || null,
    stripeAccountId: conn.stripeAccountId || resolved.stripeAccountId || null,
    businessName: conn.businessName || null,
    connectedAt: conn.connectedAt || null,
  };
}

function getAction(reqPath = '') {
  const clean = String(reqPath || '').split('?')[0].replace(/\/+$/, '');
  const parts = clean.split('/');
  return parts[parts.length - 1] || '';
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });
  const json = (statusCode, payload) => ({ statusCode, headers, body: JSON.stringify(payload) });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const auth = await verifyBearerAuth(event);
  if (!auth.authenticated) {
    return json(401, { ok: false, error: 'Authentication required to manage pricing and Stripe.' });
  }

  const rl = await checkDistributedRateLimit(`pricing-manager:${auth.uid || getClientIp(event)}`, {
    maxRequests: 60,
    windowMs: 60_000,
    tier: auth.isAdmin ? 'Admin' : 'Pro Stack',
  });
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Rate limit exceeded. Please wait briefly.' }),
    };
  }

  const action = getAction(event.path);
  const parsedBody = event.httpMethod === 'POST' ? parseJsonBody(event, 128_000) : { ok: true, data: {} };
  if (!parsedBody.ok) {
    return json(parsedBody.statusCode, { ok: false, error: parsedBody.error });
  }
  const body = parsedBody.data || {};
  const requestedTenant = event.queryStringParameters?.tenantId || body.tenantId || null;
  const tenantCheck = normalizeTenantId(requestedTenant, auth);
  if (!tenantCheck.ok) {
    return json(tenantCheck.statusCode, { ok: false, error: tenantCheck.error });
  }

  const tenantId = tenantCheck.tenantId;
  const supabaseCfg = getSupabaseServiceConfig();
  const actor = auth.email || auth.uid || 'user';

  try {
    const state = await loadTenantPricingState({ tenantId, supabaseCfg });
    const resolvedStripe = resolveStripeClientForTenant({ tenantId, tenantState: state, env: process.env });

    if (event.httpMethod === 'GET' && action === 'state') {
      await reconcileScheduledPromotions({ stripe: resolvedStripe.stripe, stripeOpts: resolvedStripe.stripeOpts, tenantState: state });
      const catalog = buildEffectiveCatalog({ tenantId, tenantState: state });
      const optimizer = computeOptimalPricingStrategy({ catalog });
      const experiments = (state.experiments || []).map((exp) => ({
        ...exp,
        stats: computeExperimentStats(exp.metrics || {}),
      }));
      return json(200, {
        ok: true,
        tenantId,
        isAdmin: Boolean(auth.isAdmin),
        connection: sanitizeConnectionForClient(state.stripeConnection, resolvedStripe),
        catalog,
        promotions: state.promotions || [],
        experiments,
        verifiedOffers: exportVerifiedAutopilotOffers({ tenantState: state }),
        auditLog: (state.auditLog || []).slice(0, 40),
        optimizerSummary: {
          healthScore: optimizer.healthScore,
          ...optimizer.summary,
        },
        envHints: {
          platformStripeConfigured: /^sk_(test|live)_/.test(String(process.env.STRIPE_SECRET_KEY || '')),
          connectConfigured: Boolean(process.env.STRIPE_CONNECT_CLIENT_ID),
          encryptionKeyDedicated: Boolean(process.env.PRICING_ENCRYPTION_KEY),
        },
      });
    }

    if (event.httpMethod !== 'POST') {
      return json(404, { ok: false, error: `Unknown pricing endpoint: ${action}` });
    }

    if (action === 'connect') {
      const mode = body.mode === 'connect' ? 'connect' : body.mode === 'disconnect' ? 'disconnect' : 'api_key';
      if (mode === 'disconnect') {
        state.stripeConnection = {
          mode: tenantId === 'sentaient' ? 'platform_env' : 'unconnected',
          stripeAccountId: null,
          encryptedApiKey: null,
          keyMask: null,
          livemode: false,
          businessName: null,
          connectedAt: null,
        };
        await saveTenantPricingState({ tenantId, state, supabaseCfg });
        return json(200, { ok: true, tenantId, connection: sanitizeConnectionForClient(state.stripeConnection, resolveStripeClientForTenant({ tenantId, tenantState: state, env: process.env })) });
      }

      if (mode === 'connect') {
        const acctId = String(body.stripeAccountId || '').trim();
        if (!/^acct_[a-zA-Z0-9]+$/.test(acctId)) {
          return json(400, { ok: false, error: 'Valid Stripe Connect account ID (acct_...) is required.' });
        }
        state.stripeConnection = {
          mode: 'connect',
          stripeAccountId: acctId,
          encryptedApiKey: null,
          keyMask: maskStripeKey(acctId),
          livemode: String(process.env.STRIPE_SECRET_KEY || '').startsWith('sk_live_'),
          businessName: String(body.businessName || acctId).slice(0, 120),
          connectedAt: new Date().toISOString(),
        };
      } else {
        const apiKey = String(body.apiKey || '').trim();
        if (!/^(sk|rk)_(test|live)_[a-zA-Z0-9]{12,}$/.test(apiKey)) {
          return json(400, { ok: false, error: 'Provide a valid Stripe Restricted or Secret API key (rk_live_..., rk_test_..., sk_live_..., or sk_test_...).' });
        }
        let businessName = String(body.businessName || '').trim() || null;
        if (body.skipLiveVerify !== true) {
          try {
            const probeStripe = new Stripe(apiKey);
            const acct = await probeStripe.accounts.retrieve();
            businessName = acct?.business_profile?.name || acct?.settings?.dashboard?.display_name || acct?.id || businessName;
          } catch (err) {
            return json(400, { ok: false, error: `Stripe key verification failed: ${err?.message || 'unauthorized key'}` });
          }
        }
        state.stripeConnection = {
          mode: 'api_key',
          stripeAccountId: null,
          encryptedApiKey: encryptSecret(apiKey),
          keyMask: maskStripeKey(apiKey),
          livemode: apiKey.includes('_live_'),
          businessName,
          connectedAt: new Date().toISOString(),
        };
      }

      const saved = await saveTenantPricingState({ tenantId, state, supabaseCfg });
      const refreshed = resolveStripeClientForTenant({ tenantId, tenantState: saved.state, env: process.env });
      return json(200, {
        ok: true,
        tenantId,
        connection: sanitizeConnectionForClient(saved.state.stripeConnection, refreshed),
      });
    }

    if (action === 'upsert-sku') {
      const skuKey = String(body.skuKey || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
      if (!skuKey || skuKey.length < 2) {
        return json(400, { ok: false, error: 'Valid skuKey is required.' });
      }
      const catalog = buildEffectiveCatalog({ tenantId, tenantState: state });
      const prevSku = catalog[skuKey] || null;
      const incoming = body.sku && typeof body.sku === 'object' ? body.sku : body;
      const mergedPrice = incoming.price !== undefined ? Number(incoming.price) : Number(prevSku?.price || 0);
      if (!Number.isFinite(mergedPrice) || mergedPrice <= 0) {
        return json(400, { ok: false, error: 'Price must be a positive number.' });
      }
      const mode = (incoming.mode || prevSku?.mode) === 'subscription' ? 'subscription' : 'payment';
      const skuDraft = {
        ...(prevSku || {}),
        key: skuKey,
        name: String(incoming.name || prevSku?.name || skuKey).slice(0, 120),
        description: String(incoming.description ?? prevSku?.description ?? '').slice(0, 500),
        group: String(incoming.group || prevSku?.group || 'custom'),
        appId: incoming.appId || prevSku?.appId || null,
        price: mergedPrice,
        annualPrice: incoming.annualPrice !== undefined
          ? (incoming.annualPrice === null || incoming.annualPrice === '' ? null : Number(incoming.annualPrice))
          : (prevSku?.annualPrice ?? null),
        currency: String(incoming.currency || prevSku?.currency || 'usd').toLowerCase(),
        mode,
        interval: mode === 'subscription' ? ((incoming.interval || prevSku?.interval) === 'year' ? 'year' : 'month') : null,
        credits: Number(incoming.credits ?? prevSku?.credits ?? 0),
        taxBehavior: ['exclusive', 'inclusive', 'unspecified'].includes(incoming.taxBehavior) ? incoming.taxBehavior : (prevSku?.taxBehavior || 'exclusive'),
        active: incoming.active !== undefined ? Boolean(incoming.active) : true,
      };

      const syncToStripeNow = body.syncToStripe !== false && Boolean(resolvedStripe.stripe);
      const syncRes = await syncSkuToStripe({
        stripe: syncToStripeNow ? resolvedStripe.stripe : null,
        stripeOpts: resolvedStripe.stripeOpts,
        skuKey,
        sku: skuDraft,
        tenantId,
        prevSku,
        createPaymentLink: body.createPaymentLink !== false,
        archivePreviousPrice: body.archivePreviousPrice !== false,
        dryRun: body.dryRun === true || !syncToStripeNow,
        actor,
        state,
      });

      if (body.dryRun === true) {
        return json(200, { ok: true, dryRun: true, preview: syncRes });
      }

      const finalSku = syncToStripeNow
        ? syncRes.synced
        : { ...skuDraft, version: Number(prevSku?.version || 0) + 1, needsStripeSync: true };

      if (!prevSku || prevSku.isCustom) {
        state.customSkus[skuKey] = finalSku;
      }
      state.catalogOverrides[skuKey] = finalSku;

      if (!syncToStripeNow) {
        state.auditLog = [
          {
            id: `aud_${Date.now()}_local`,
            at: new Date().toISOString(),
            actor,
            action: prevSku ? 'price_updated_pending_stripe' : 'sku_created_pending_stripe',
            skuKey,
            prevPrice: prevSku ? Number(prevSku.price) : null,
            nextPrice: finalSku.price,
            prevStripePriceId: prevSku?.stripePriceId || null,
            nextStripePriceId: finalSku.stripePriceId || null,
          },
          ...(state.auditLog || []),
        ].slice(0, 200);
      }

      await saveTenantPricingState({ tenantId, state, supabaseCfg });
      await syncPricingOffersToAutopilot({ tenantId, tenantState: state, supabaseCfg });
      return json(200, {
        ok: true,
        skuKey,
        sku: finalSku,
        syncedWithStripe: syncToStripeNow,
        archivedPriceId: syncRes.archivedPriceId || null,
      });
    }

    if (action === 'sync-catalog') {
      const catalog = buildEffectiveCatalog({ tenantId, tenantState: state });
      const filterGroup = body.group ? String(body.group).trim() : null;
      const filterSku = body.skuKey ? String(body.skuKey).trim() : null;
      const dryRun = body.dryRun === true || !resolvedStripe.stripe;
      const targets = Object.entries(catalog).filter(([k, v]) => {
        if (filterSku && k !== filterSku) return false;
        if (filterGroup && v.group !== filterGroup) return false;
        return Number(v.price) > 0;
      });

      const results = [];
      for (const [skuKey, sku] of targets) {
        const res = await syncSkuToStripe({
          stripe: dryRun ? null : resolvedStripe.stripe,
          stripeOpts: resolvedStripe.stripeOpts,
          skuKey,
          sku,
          tenantId,
          prevSku: sku,
          createPaymentLink: body.createPaymentLink !== false,
          archivePreviousPrice: body.archivePreviousPrice !== false,
          dryRun,
          actor,
          state: dryRun ? null : state,
        });
        results.push(res);
        if (!dryRun && res.synced) {
          state.catalogOverrides[skuKey] = res.synced;
        }
      }

      if (!dryRun) {
        await saveTenantPricingState({ tenantId, state, supabaseCfg });
        await syncPricingOffersToAutopilot({ tenantId, tenantState: state, supabaseCfg });
      }
      return json(200, {
        ok: true,
        dryRun,
        stripeConnected: Boolean(resolvedStripe.stripe),
        count: results.length,
        results: results.slice(0, 100),
      });
    }

    if (action === 'rollback') {
      const skuKey = String(body.skuKey || '').trim();
      if (!skuKey) return json(400, { ok: false, error: 'skuKey is required for rollback.' });
      const res = await rollbackSkuPrice({
        stripe: resolvedStripe.stripe,
        stripeOpts: resolvedStripe.stripeOpts,
        tenantState: state,
        skuKey,
        auditEntryId: body.auditEntryId || null,
        actor,
      });
      await saveTenantPricingState({ tenantId, state, supabaseCfg });
      return json(200, { ok: true, ...res });
    }

    if (action === 'promo') {
      const op = String(body.op || 'create').toLowerCase();
      if (op === 'reconcile') {
        const rec = await reconcileScheduledPromotions({
          stripe: resolvedStripe.stripe,
          stripeOpts: resolvedStripe.stripeOpts,
          tenantState: state,
        });
        await saveTenantPricingState({ tenantId, state, supabaseCfg });
        const offers = await syncPricingOffersToAutopilot({ tenantId, tenantState: state, supabaseCfg });
        return json(200, { ok: true, ...rec, verifiedOffers: offers });
      }
      if (op === 'toggle') {
        const promo = (state.promotions || []).find((p) => p.id === body.id || p.code === String(body.code || '').toUpperCase());
        if (!promo) return json(404, { ok: false, error: 'Promotion not found.' });
        const nextActive = body.active !== undefined ? Boolean(body.active) : !promo.active;
        promo.active = nextActive;
        promo.status = nextActive ? 'active' : 'paused';
        promo.updatedAt = new Date().toISOString();
        if (resolvedStripe.stripe && promo.stripePromotionCodeId) {
          await resolvedStripe.stripe.promotionCodes.update(promo.stripePromotionCodeId, { active: nextActive }, resolvedStripe.stripeOpts);
        }
        await saveTenantPricingState({ tenantId, state, supabaseCfg });
        const offers = await syncPricingOffersToAutopilot({ tenantId, tenantState: state, supabaseCfg });
        return json(200, { ok: true, promo, verifiedOffers: offers });
      }

      const promo = await createOrUpdatePromotion({
        stripe: resolvedStripe.stripe,
        stripeOpts: resolvedStripe.stripeOpts,
        tenantId,
        promoInput: body,
        dryRun: body.dryRun === true,
      });
      if (body.dryRun !== true) {
        state.promotions = [promo, ...(state.promotions || []).filter((p) => p.code !== promo.code)];
        await saveTenantPricingState({ tenantId, state, supabaseCfg });
        await syncPricingOffersToAutopilot({ tenantId, tenantState: state, supabaseCfg });
      }
      return json(200, { ok: true, promo, verifiedOffers: exportVerifiedAutopilotOffers({ tenantState: state }) });
    }

    if (action === 'experiment') {
      const op = String(body.op || 'create').toLowerCase();
      if (op === 'record') {
        const exp = (state.experiments || []).find((e) => e.id === body.experimentId);
        if (!exp) return json(404, { ok: false, error: 'Experiment not found.' });
        const m = exp.metrics || { controlViews: 0, controlConversions: 0, controlRevenueCents: 0, variantViews: 0, variantConversions: 0, variantRevenueCents: 0 };
        const patch = body.metrics || {};
        exp.metrics = {
          controlViews: Number(patch.controlViews ?? m.controlViews),
          controlConversions: Number(patch.controlConversions ?? m.controlConversions),
          controlRevenueCents: Number(patch.controlRevenueCents ?? m.controlRevenueCents),
          variantViews: Number(patch.variantViews ?? m.variantViews),
          variantConversions: Number(patch.variantConversions ?? m.variantConversions),
          variantRevenueCents: Number(patch.variantRevenueCents ?? m.variantRevenueCents),
        };
        await saveTenantPricingState({ tenantId, state, supabaseCfg });
        return json(200, { ok: true, experiment: { ...exp, stats: computeExperimentStats(exp.metrics) } });
      }
      if (op === 'promote') {
        const promoted = await promoteExperimentWinner({
          stripe: resolvedStripe.stripe,
          stripeOpts: resolvedStripe.stripeOpts,
          tenantId,
          tenantState: state,
          experimentId: body.experimentId,
          winner: body.winner || 'variant',
          actor,
        });
        await saveTenantPricingState({ tenantId, state, supabaseCfg });
        return json(200, { ok: true, ...promoted });
      }
      if (op === 'pause') {
        const exp = (state.experiments || []).find((e) => e.id === body.experimentId);
        if (!exp) return json(404, { ok: false, error: 'Experiment not found.' });
        exp.status = 'paused';
        await saveTenantPricingState({ tenantId, state, supabaseCfg });
        return json(200, { ok: true, experiment: exp });
      }

      const exp = await createPriceExperiment({
        stripe: resolvedStripe.stripe,
        stripeOpts: resolvedStripe.stripeOpts,
        tenantId,
        tenantState: state,
        input: body,
        actor,
      });
      await saveTenantPricingState({ tenantId, state, supabaseCfg });
      return json(200, { ok: true, experiment: { ...exp, stats: computeExperimentStats(exp.metrics) } });
    }

    if (action === 'optimize') {
      const catalog = buildEffectiveCatalog({ tenantId, tenantState: state });
      const deterministic = computeOptimalPricingStrategy({
        catalog,
        conversionMetrics: body.conversionMetrics || {},
        scopeBrand: body.scopeBrand || null,
      });
      if (body.useAi === true) {
        const enriched = await generateAiPricingRecommendations({
          deterministicReport: deterministic,
          catalogSlice: catalog,
          brandMeta: body.scopeBrand ? { name: body.scopeBrand } : { name: tenantId === 'sentaient' ? 'SentAIent' : 'Client Brand' },
        });
        return json(200, { ok: true, tenantId, ...enriched });
      }
      return json(200, { ok: true, tenantId, ...deterministic });
    }

    if (action === 'sync-live-from-stripe') {
      if (!resolvedStripe.stripe) {
        return json(400, { ok: false, error: 'Connect a Stripe account or configure STRIPE_SECRET_KEY first.' });
      }
      const [products, prices, promoCodes] = await Promise.all([
        resolvedStripe.stripe.products.list({ limit: 100, active: true }, resolvedStripe.stripeOpts),
        resolvedStripe.stripe.prices.list({ limit: 100, active: true }, resolvedStripe.stripeOpts),
        resolvedStripe.stripe.promotionCodes.list({ limit: 100, active: true }, resolvedStripe.stripeOpts),
      ]);
      const priceById = new Map((prices?.data || []).map((p) => [p.id, p]));
      let importedCount = 0;
      for (const prod of products?.data || []) {
        const key = prod?.metadata?.catalogKey || `stripe_${prod.id}`;
        const defaultPriceId = typeof prod.default_price === 'string' ? prod.default_price : prod.default_price?.id;
        const priceObj = defaultPriceId
          ? priceById.get(defaultPriceId)
          : (prices?.data || []).find((p) => p.product === prod.id);
        if (!priceObj || typeof priceObj.unit_amount !== 'number') continue;
        const entry = {
          key,
          name: prod.name,
          description: prod.description || '',
          group: prod?.metadata?.group || 'stripe_live',
          appId: prod?.metadata?.appId || null,
          price: priceObj.unit_amount / 100,
          currency: priceObj.currency || 'usd',
          mode: priceObj.recurring ? 'subscription' : 'payment',
          interval: priceObj.recurring?.interval || null,
          stripeProductId: prod.id,
          stripePriceId: priceObj.id,
          active: true,
          lastPulledAt: new Date().toISOString(),
        };
        if (!state.catalogOverrides[key] && tenantId !== 'sentaient') {
          state.customSkus[key] = entry;
        }
        state.catalogOverrides[key] = { ...(state.catalogOverrides[key] || {}), ...entry };
        importedCount += 1;
      }
      await saveTenantPricingState({ tenantId, state, supabaseCfg });
      return json(200, {
        ok: true,
        importedProducts: importedCount,
        livePromoCodes: (promoCodes?.data || []).map((pc) => ({ id: pc.id, code: pc.code, active: pc.active })),
      });
    }

    return json(404, { ok: false, error: `Unknown pricing action: ${action}` });
  } catch (err) {
    console.error('[StripePricingManager]', err?.message || err);
    return json(400, { ok: false, error: err?.message || 'Pricing operation failed.' });
  }
};
