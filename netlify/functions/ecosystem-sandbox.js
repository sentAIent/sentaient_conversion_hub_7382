/**
 * Netlify Serverless Function: Real Ecosystem Telemetry & AI Sandbox Actions
 * - GET  /api/ecosystem/telemetry      -> Real counts from Supabase tables + optional static telemetry
 * - POST /api/ecosystem/legal-audit    -> Gemini 2.5 Flash Legal Eagle contract clause audit
 * - POST /api/ecosystem/sphinx-recon   -> Gemini 2.5 Flash Sphinx parcel & CRE underwriting analysis
 * - POST /api/ecosystem/matrix-blueprint -> Gemini 2.5 Flash Matrix + LightSpeed architecture blueprint
 */

const fs = require('fs');
const path = require('path');
const {
  checkDistributedRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
  sanitizePromptInput,
  verifyBearerAuth,
} = require('./_security');

async function countSupabaseRows(cfg, table) {
  if (!cfg.enabled) return null;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/${table}?select=*&limit=1`, {
      method: 'HEAD',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        Prefer: 'count=exact',
      },
    });
    if (!res.ok) return null;
    const range = res.headers.get('content-range') || '';
    const m = range.match(/\/(\d+)$/);
    return m ? Number(m[1]) : 0;
  } catch {
    return null;
  }
}

async function handleTelemetry(headers) {
  const cfg = getSupabaseServiceConfig();
  let pyramidData = null;
  try {
    const telemetryPath = path.resolve(__dirname, '../../public/pyramid_telemetry.json');
    if (fs.existsSync(telemetryPath)) {
      pyramidData = JSON.parse(fs.readFileSync(telemetryPath, 'utf8'));
    }
  } catch {}

  const [sessionsCount, eventsCount, passportCount, campaignsCount] = await Promise.all([
    countSupabaseRows(cfg, 'analytics_sessions'),
    countSupabaseRows(cfg, 'analytics_events'),
    countSupabaseRows(cfg, 'passport_accounts'),
    countSupabaseRows(cfg, 'autopilot_campaigns'),
  ]);

  let pyramidProfit = null;
  let pyramidStreams = null;
  if (Array.isArray(pyramidData?.pillars) && pyramidData.pillars.length > 0) {
    pyramidStreams = pyramidData.pillars.length;
    pyramidProfit = pyramidData.pillars.reduce((acc, p) => {
      const val = parseFloat(String(p.profit || '0').replace(/[^0-9.-]/g, ''));
      return acc + (Number.isFinite(val) ? val : 0);
    }, 0);
  } else if (typeof pyramidData?.financials?.gross_revenue_dollars === 'number') {
    pyramidProfit = pyramidData.financials.gross_revenue_dollars;
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      ok: true,
      source: cfg.enabled ? 'supabase' : 'telemetry-file',
      updatedAt: new Date().toISOString(),
      supabaseConnected: cfg.enabled,
      counts: {
        sessions: sessionsCount,
        events: eventsCount,
        passports: passportCount,
        campaigns: campaignsCount,
      },
      pyramidProfit,
      pyramidStreams,
      treasuryBalanceDollars:
        typeof pyramidData?.treasury?.balance_cents === 'number'
          ? pyramidData.treasury.balance_cents / 100
          : null,
      solvencyScore: pyramidData?.solvency_health_score ?? null,
      marginPct: pyramidData?.financials?.estimated_margin_pct ?? null,
      activeAppsCount: 14,
    }),
  };
}

async function callGeminiJson(prompt) {
  const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY ||
    process.env.GEMINI_KEY ||
    '';
  if (!apiKey) {
    return { configured: false, error: 'GEMINI_API_KEY is not configured for live AI sandbox analysis.' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14_000);
  try {
    const models = ['gemini-3.5-flash-lite', 'gemini-flash-latest'];
    let res = null;
    for (const model of models) {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.25,
              maxOutputTokens: 900,
              responseMimeType: 'application/json',
            },
          }),
          signal: controller.signal,
        }
      );
      if (res.ok) break;
    }
    clearTimeout(timeout);
    if (!res || !res.ok) {
      return { configured: true, error: `Upstream Gemini HTTP ${res ? res.status : 0}` };
    }
    const json = await res.json().catch(() => null);
    let raw = (json?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || '').join('').trim();
    raw = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(raw);
    return { configured: true, data: parsed };
  } catch (err) {
    clearTimeout(timeout);
    return { configured: true, error: err?.message || 'AI analysis failed.' };
  }
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { allowPublicEmbeds: true, methods: 'GET, POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const reqPath = (event.path || '').toLowerCase();
  if (event.httpMethod === 'GET' && reqPath.endsWith('/telemetry')) {
    return handleTelemetry(headers);
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
  }

  const clientIp = getClientIp(event);
  const auth = await verifyBearerAuth(event);
  const rl = await checkDistributedRateLimit(`ecosystem-sandbox:${auth.uid || clientIp}`, {
    maxRequests: 20,
    windowMs: 60_000,
    tier: auth.isAdmin ? 'Admin' : auth.authenticated ? 'Pro Stack' : 'Explorer',
  });
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...headers, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Sandbox rate limit exceeded. Wait a minute before retrying.' }),
    };
  }

  const parsedBody = parseJsonBody(event, 64_000);
  if (!parsedBody.ok) {
    return { statusCode: parsedBody.statusCode, headers, body: JSON.stringify({ ok: false, error: parsedBody.error }) };
  }
  const body = parsedBody.data || {};
  const action = reqPath.split('/').filter(Boolean).pop();

  if (action === 'legal-audit') {
    const clause = sanitizePromptInput(String(body.clause || ''), 4000);
    if (clause.length < 10) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ ok: false, error: 'Enter a contract clause (at least 10 characters) to audit.' }),
      };
    }

    const prompt = [
      'You are sentAIent Legal Eagle. Audit the exact legal clause below.',
      'Return JSON with exactly these keys:',
      '{ "flags": string[] (2-4 specific risk findings referencing terms in the clause), "recommendedRedline": string (concise counter-language), "overallRisk": "LOW" | "MEDIUM" | "HIGH" }',
      `CLAUSE:\n${clause}`,
    ].join('\n\n');

    const ai = await callGeminiJson(prompt);
    if (!ai.configured) {
      return { statusCode: 503, headers, body: JSON.stringify({ ok: false, error: ai.error }) };
    }
    if (ai.error || !Array.isArray(ai.data?.flags)) {
      return { statusCode: 502, headers, body: JSON.stringify({ ok: false, error: ai.error || 'Invalid AI legal audit output.' }) };
    }
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        source: 'live-api',
        flags: ai.data.flags.slice(0, 6),
        recommendedRedline: ai.data.recommendedRedline || null,
        overallRisk: ai.data.overallRisk || 'MEDIUM',
      }),
    };
  }

  if (action === 'sphinx-recon') {
    const query = sanitizePromptInput(String(body.query || ''), 500);
    if (query.length < 4) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ ok: false, error: 'Enter a city, address, ZIP code, or parcel description.' }),
      };
    }

    const prompt = [
      'You are sentAIent Sphinx, a commercial & residential real estate underwriting AI.',
      'Evaluate the location/asset below realistically (label estimates clearly as indicative underwriting bands, not live MLS feeds).',
      'Return JSON with keys: { "parcel": string, "estCapRate": string, "zoning": string, "floodZone": string, "noiUpside": string, "diligenceChecks": string[] }',
      `MARKET / PARCEL INPUT:\n${query}`,
    ].join('\n\n');

    const ai = await callGeminiJson(prompt);
    if (!ai.configured) {
      return { statusCode: 503, headers, body: JSON.stringify({ ok: false, error: ai.error }) };
    }
    if (ai.error || !ai.data?.estCapRate) {
      return { statusCode: 502, headers, body: JSON.stringify({ ok: false, error: ai.error || 'Invalid AI parcel recon output.' }) };
    }
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        source: 'live-api',
        parcel: ai.data.parcel || query,
        estCapRate: ai.data.estCapRate,
        zoning: ai.data.zoning || 'Commercial / Mixed-Use Review',
        floodZone: ai.data.floodZone || 'Verify FEMA NFHL panel',
        noiUpside: ai.data.noiUpside || 'Run lease-audit & CAM recovery review',
        diligenceChecks: Array.isArray(ai.data.diligenceChecks) ? ai.data.diligenceChecks.slice(0, 4) : [],
      }),
    };
  }

  if (action === 'matrix-blueprint') {
    const specPrompt = sanitizePromptInput(String(body.prompt || ''), 1200);
    if (specPrompt.length < 5) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ ok: false, error: 'Describe the system or product to architect.' }),
      };
    }

    const prompt = [
      'You are sentAIent Matrix + LightSpeed (Principal Architect & AI CTO).',
      'Return JSON with keys: { "stack": string, "endpoints": string[] (3-5 concrete API routes), "edgeSla": string, "securityControls": string[] }',
      `REQUIREMENT:\n${specPrompt}`,
    ].join('\n\n');

    const ai = await callGeminiJson(prompt);
    if (!ai.configured) {
      return { statusCode: 503, headers, body: JSON.stringify({ ok: false, error: ai.error }) };
    }
    if (ai.error || !ai.data?.stack) {
      return { statusCode: 502, headers, body: JSON.stringify({ ok: false, error: ai.error || 'Invalid AI blueprint output.' }) };
    }
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        source: 'live-api',
        stack: ai.data.stack,
        endpoints: Array.isArray(ai.data.endpoints) ? ai.data.endpoints.slice(0, 6) : [],
        edgeSla: ai.data.edgeSla || 'Zero-Trust Auth + Rate Limiting + CSP',
        securityControls: Array.isArray(ai.data.securityControls) ? ai.data.securityControls.slice(0, 4) : [],
      }),
    };
  }

  return {
    statusCode: 404,
    headers,
    body: JSON.stringify({ ok: false, error: `Unknown ecosystem sandbox action: ${action}` }),
  };
};
