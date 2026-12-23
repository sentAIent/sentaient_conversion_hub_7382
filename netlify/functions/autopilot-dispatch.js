/**
 * Netlify Serverless Function: Autopilot Campaign, Drip & A/B Variant Dispatch Gateway
 * Validates Maya Video & Remix campaigns, optionally dispatches to external AUTOPILOT_WEBHOOK_URL,
 * and returns structured campaign orchestration receipts without leaking credentials.
 */
const {
  checkDistributedRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
  sanitizePromptInput,
  verifyBearerAuth,
} = require('./_security');

const VALID_DRIP_PRESETS = new Set([
  'flash_social_blitz',
  'b2b_authority_funnel',
  'icebreaker_viral_loop',
  'omnichannel_launch_pack',
]);

const SENTAIENT_INTERNAL_BRAND_RE =
  /^(sentaient|sphinx|contangoquant|contango|liquid|pyramid|autopilot|maya|matrix|lightspeed|legaleagle|legal|mindwave|elevate|icebreaker|interstellar|fantasyquant|fantasy)$/i;

function isInternalBrandName(name) {
  const key = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!key) return true;
  return SENTAIENT_INTERNAL_BRAND_RE.test(key) || /sentaient|autopilot|contango|fantasyquant|legaleagle|lightspeed|interstellar|icebreaker|mindwave|elevate|pyramid|sphinx|liquid|maya|matrix/i.test(key);
}

function isSafeHttpUrl(url) {
  const s = String(url || '').trim();
  return /^https?:\/\//i.test(s) && s.length <= 2000;
}

exports.handler = async (event) => {
  const secHeaders = getSecurityHeaders(event, { allowPublicEmbeds: true, methods: 'GET, POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: secHeaders, body: '' };
  }

  if (event.httpMethod === 'GET') {
    const connected = Boolean(process.env.AUTOPILOT_WEBHOOK_URL);
    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        connected,
        mode: connected ? 'webhook' : 'queue_ready',
        supportedDripPresets: Array.from(VALID_DRIP_PRESETS),
      }),
    };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
  }

  const clientIp = getClientIp(event);
  const preAuth = await verifyBearerAuth(event);
  const rl = await checkDistributedRateLimit(`autopilot-dispatch:${preAuth.uid || clientIp}`, {
    maxRequests: 30,
    windowMs: 60_000,
    tier: preAuth.isAdmin ? 'Admin' : preAuth.authenticated ? 'Pro Stack' : 'Explorer',
  });
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...secHeaders, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Too many Autopilot requests. Try again shortly.' }),
    };
  }

  const parsed = parseJsonBody(event, 180_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers: secHeaders, body: JSON.stringify({ ok: false, error: parsed.error }) };
  }

  const body = parsed.data || {};
  const campaignTitle = sanitizePromptInput(String(body.campaignTitle || ''), 160);
  if (!campaignTitle) {
    return {
      statusCode: 400,
      headers: secHeaders,
      body: JSON.stringify({ ok: false, error: 'campaignTitle is required.' }),
    };
  }

  const dripPresetId = VALID_DRIP_PRESETS.has(body.dripPresetId) ? body.dripPresetId : 'flash_social_blitz';
  const brandName = sanitizePromptInput(String(body.brandName || 'sentAIent'), 80);
  const roleId = sanitizePromptInput(String(body.roleId || 'spokesperson'), 48);
  const utmBaseUrl = isSafeHttpUrl(body.utmBaseUrl) ? String(body.utmBaseUrl).trim() : 'https://sentaient.com';
  const platforms = Array.isArray(body.platforms)
    ? Array.from(new Set(body.platforms.map((p) => sanitizePromptInput(String(p), 32)).filter(Boolean))).slice(0, 12)
    : [];
  const variants = Array.isArray(body.variants) ? body.variants.slice(0, 5) : [];
  const scheduleSteps = Array.isArray(body.scheduleSteps) ? body.scheduleSteps.slice(0, 10) : [];

  if (variants.length === 0 && scheduleSteps.length === 0) {
    return {
      statusCode: 400,
      headers: secHeaders,
      body: JSON.stringify({ ok: false, error: 'Provide at least one campaign variant or drip step.' }),
    };
  }

  const campaignId = `ap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const isInternalBrand = isInternalBrandName(brandName);

  if (!preAuth.isAdmin && isInternalBrand) {
    return {
      statusCode: 403,
      headers: secHeaders,
      body: JSON.stringify({
        ok: false,
        adminRequired: true,
        error: 'Admin access required to dispatch campaigns for SentAIent brands. Create or select your own brand to run client workflows.',
      }),
    };
  }

  let dispatchedMode = preAuth.isAdmin ? 'queue_ready' : 'client_local_workspace';

  if (preAuth.isAdmin && process.env.AUTOPILOT_WEBHOOK_URL) {
    try {
      const res = await fetch(process.env.AUTOPILOT_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.AUTOPILOT_API_SECRET ? { 'X-Autopilot-Secret': process.env.AUTOPILOT_API_SECRET } : {}),
        },
        body: JSON.stringify({
          campaignId,
          campaignTitle,
          brandName,
          roleId,
          dripPresetId,
          platforms,
          utmBaseUrl,
          variants,
          scheduleSteps,
        }),
      });
      if (res.ok) {
        dispatchedMode = 'webhook';
      }
    } catch {
      // Graceful fallback to local queue receipt
    }
  }

  let persisted = false;
  if (preAuth.isAdmin) {
    const cfg = getSupabaseServiceConfig();
    if (cfg.enabled) {
      const dbRes = await fetch(`${cfg.url}/rest/v1/autopilot_campaigns`, {
        method: 'POST',
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          campaign_id: campaignId,
          email: preAuth.authenticated ? preAuth.email : null,
          campaign_title: campaignTitle,
          brand_name: brandName,
          role_id: roleId,
          drip_preset_id: dripPresetId,
          platforms,
          utm_base_url: utmBaseUrl,
          variants,
          schedule_steps: scheduleSteps,
          dispatched_mode: dispatchedMode,
        }),
      }).catch(() => null);
      persisted = Boolean(dbRes?.ok);
    }
  }

  return {
    statusCode: 200,
    headers: secHeaders,
    body: JSON.stringify({
      ok: true,
      campaignId,
      dispatchedMode,
      persisted,
      dripPresetId,
      queuedVariants: variants.length,
      scheduledStepsCount: scheduleSteps.length,
      utmBaseUrl,
      receivedAt: new Date().toISOString(),
    }),
  };
};
