/**
 * Netlify Serverless Function: Live 14-App Maya Remote Config API
 * GET  /api/maya-app-config?app=<appId>  -> Returns canonical app preset + optional Supabase override + firstPartyVerified
 * POST /api/maya-app-config               -> Admin-only live update / kill-switch stored in Supabase
 */

const {
  assertSafeIdentifier,
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  sanitizePromptInput,
  verifyBearerAuth,
} = require('./_security');
const {
  getSentaientAppEmbedPreset,
  isFirstPartySentaientOrigin,
  SENTAIENT_APP_EMBED_PRESETS,
} = require('./_maya-app-presets');

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    '';
  return { url, key, enabled: Boolean(url && key) };
}

async function fetchRemoteAppOverride(appId) {
  const cfg = getSupabaseConfig();
  if (!cfg.enabled) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `${cfg.url}/rest/v1/maya_app_configs?app_id=eq.${encodeURIComponent(appId)}&select=config,disabled,updated_at&limit=1`,
      {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return rows[0];
  } catch {
    return null;
  }
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, {
    allowPublicEmbeds: true,
    methods: 'GET, POST, OPTIONS',
  });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  const clientIp = getClientIp(event);
  const rl = checkRateLimit(`maya_cfg:${clientIp}`, 120, 60_000);
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ error: 'Too many config requests.' }),
    };
  }

  const origin = String(event?.headers?.origin || event?.headers?.Origin || '').trim();
  const referer = String(event?.headers?.referer || event?.headers?.Referer || '').trim();
  let refOrigin = origin;
  if (!refOrigin && referer) {
    try {
      refOrigin = new URL(referer).origin;
    } catch {}
  }

  if (event.httpMethod === 'GET') {
    const appParam = String(event?.queryStringParameters?.app || 'sentaient').trim();
    const idCheck = assertSafeIdentifier(appParam, 'app');
    const cleanApp = idCheck.valid ? idCheck.value.toLowerCase() : 'sentaient';
    const preset = getSentaientAppEmbedPreset(cleanApp);
    const firstPartyVerified = Boolean(preset && isFirstPartySentaientOrigin(refOrigin));
    const resolvedPreset = preset || SENTAIENT_APP_EMBED_PRESETS.sentaient;

    const remote = await fetchRemoteAppOverride(resolvedPreset.appId);
    const mergedConfig = {
      ...resolvedPreset,
      ...(remote?.config && typeof remote.config === 'object' ? remote.config : {}),
      disabled: Boolean(remote?.disabled),
      features: {
        ...resolvedPreset.features,
        ...(remote?.config?.features && typeof remote.config.features === 'object'
          ? remote.config.features
          : {}),
      },
    };

    return {
      statusCode: 200,
      headers: {
        ...headers,
        'Cache-Control': 'public, max-age=60',
      },
      body: JSON.stringify({
        ok: true,
        appId: resolvedPreset.appId,
        matchedPreset: Boolean(preset),
        firstPartyVerified,
        disabled: Boolean(mergedConfig.disabled),
        config: mergedConfig,
      }),
    };
  }

  if (event.httpMethod === 'POST') {
    const auth = await verifyBearerAuth(event);
    if (!auth.authenticated || !auth.isAdmin) {
      return {
        statusCode: 401,
        headers,
        body: JSON.stringify({ error: 'Authenticated sentAIent Admin authorization required.' }),
      };
    }

    const parsed = parseJsonBody(event, 64_000);
    if (!parsed.ok) {
      return {
        statusCode: parsed.statusCode,
        headers,
        body: JSON.stringify({ error: parsed.error }),
      };
    }

    const body = parsed.data;
    const idCheck = assertSafeIdentifier(body.appId || 'sentaient', 'appId');
    if (!idCheck.valid) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: idCheck.reason }) };
    }
    const cleanAppId = idCheck.value.toLowerCase();
    const preset = getSentaientAppEmbedPreset(cleanAppId);
    if (!preset) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'Unknown sentAIent app preset.' }) };
    }

    const safePatch = {
      ...(body.welcomeGreeting
        ? { welcomeGreeting: sanitizePromptInput(body.welcomeGreeting, 400) }
        : {}),
      ...(body.roleInstructions
        ? { roleInstructions: sanitizePromptInput(body.roleInstructions, 1600) }
        : {}),
      ...(typeof body.gpuFriendlyDefault === 'boolean'
        ? { gpuFriendlyDefault: body.gpuFriendlyDefault }
        : {}),
      ...(typeof body.audioDucking === 'boolean' ? { audioDucking: body.audioDucking } : {}),
      ...(body.features && typeof body.features === 'object' ? { features: body.features } : {}),
    };

    const cfg = getSupabaseConfig();
    if (!cfg.enabled) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          ok: true,
          mode: 'local_preview',
          appId: cleanAppId,
          disabled: Boolean(body.disabled),
          config: { ...preset, ...safePatch },
        }),
      };
    }

    const upsertRes = await fetch(`${cfg.url}/rest/v1/maya_app_configs?on_conflict=app_id`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({
        app_id: cleanAppId,
        config: safePatch,
        disabled: Boolean(body.disabled),
        updated_by: auth.email || auth.uid,
        updated_at: new Date().toISOString(),
      }),
    });

    return {
      statusCode: upsertRes.ok ? 200 : 502,
      headers,
      body: JSON.stringify({
        ok: upsertRes.ok,
        appId: cleanAppId,
        disabled: Boolean(body.disabled),
        config: { ...preset, ...safePatch },
      }),
    };
  }

  return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
};
