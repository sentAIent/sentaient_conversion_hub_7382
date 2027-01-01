/**
 * Netlify Serverless Function: Autopilot Planner, Calendar & Proactive Notifications API
 * Handles saved Day/Week/Month plans, notification preferences (Email, SMS, Mobile Push/In-App),
 * and proactive check-in dispatches with clean validation & zero mocked send states.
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[1-9]\d{7,14}$/;
const VALID_HORIZONS = new Set(['day', 'week', 'month', 'custom']);
const VALID_CADENCES = new Set(['daily_morning', 'twice_daily', 'weekly_sunday', 'manual']);

const INTERNAL_SENTAIENT_BRAND_SLUGS = new Set([
  'sentaient',
  'mindwave',
  'interstellar',
  'maya',
  'autopilot',
  'icebreaker',
  'elevate',
  'legaleagle',
  'sphinx',
  'fantasyquant',
  'contangoquant',
  'lightspeed',
  'pyramid',
  'liquid',
  'matrix',
]);

function isInternalBrandId(val) {
  const norm = String(val || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!norm) return false;
  return INTERNAL_SENTAIENT_BRAND_SLUGS.has(norm);
}

function sanitizeTenantUid(uid) {
  return String(uid || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
}

function validatePublicHttpsUrl(rawUrl) {
  const input = String(rawUrl || '').trim();
  if (!input) return { ok: false, error: 'Website URL is required.' };
  const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: 'Enter a valid public website URL (e.g. https://yourbrand.com).' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'Only http/https URLs are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'URLs with embedded credentials are not allowed.' };
  }
  const host = String(parsed.hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || (!host.includes('.') && host !== 'localhost')) {
    return { ok: false, error: 'Enter a valid public domain name.' };
  }
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    host === '::1' ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('fe80:')
  ) {
    return { ok: false, error: 'Local, private, and internal addresses are blocked for security.' };
  }
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    ) {
      return { ok: false, error: 'Private, loopback, and metadata IP ranges are blocked for security.' };
    }
  }
  parsed.protocol = 'https:';
  parsed.hash = '';
  return { ok: true, url: parsed.toString(), hostname: host };
}

function decodeHtmlEntities(s) {
  return String(s || '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaContent(html, patternList = []) {
  for (const re of patternList) {
    const m = html.match(re);
    if (m && m[1]) return decodeHtmlEntities(m[1]);
  }
  return '';
}

function extractBrandSignalsFromHtml(html = '', url = '') {
  const safeHtml = String(html || '').slice(0, 260000);
  let hostname = '';
  try { hostname = new URL(url).hostname.replace(/^www\./i, ''); } catch { hostname = ''; }
  const title = extractMetaContent(safeHtml, [
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i,
    /<title[^>]*>([\s\S]*?)<\/title>/i,
  ]);
  const description = extractMetaContent(safeHtml, [
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i,
  ]);
  const ogImage = extractMetaContent(safeHtml, [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
  ]);
  const themeColor = extractMetaContent(safeHtml, [
    /<meta[^>]+name=["']theme-color["'][^>]+content=["'](#[0-9a-f]{3,8})["']/i,
  ]);
  const iconHref = extractMetaContent(safeHtml, [
    /<link[^>]+rel=["'](?:apple-touch-icon|icon|shortcut icon)["'][^>]+href=["']([^"']+)["']/i,
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'](?:apple-touch-icon|icon|shortcut icon)["']/i,
  ]);
  const h1Match = safeHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1 = h1Match ? decodeHtmlEntities(h1Match[1].replace(/<[^>]+>/g, ' ')).slice(0, 140) : '';
  const h2Matches = Array.from(safeHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi))
    .map((m) => decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' ')).slice(0, 90))
    .filter((t) => t.length >= 6 && t.length <= 90)
    .slice(0, 5);
  const priceHints = Array.from(new Set(
    (safeHtml.replace(/<[^>]+>/g, ' ').match(/\$\d{1,4}(?:\.\d{2})?(?:\s*\/\s*(?:mo|month|yr|year))?/gi) || [])
      .slice(0, 6)
  ));
  let logoUrl = '';
  const rawIcon = iconHref || ogImage;
  if (rawIcon && url) {
    try { logoUrl = new URL(rawIcon, url).toString(); } catch { logoUrl = ''; }
  }
  const fallbackName = hostname
    ? hostname.split('.')[0].replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : 'My Brand';
  const cleanedBrandName = (title.split(/[|\-–—•:]/)[0] || '').trim() || fallbackName;

  return {
    name: cleanedBrandName.slice(0, 48),
    title: title.slice(0, 120),
    description: description.slice(0, 260),
    h1,
    h2s: h2Matches,
    themeColor: /^#[0-9a-f]{6}$/i.test(themeColor) ? themeColor : '',
    logoUrl,
    ogImage,
    priceHints,
    hostname,
  };
}

function buildStarterOnboardingAssets(brandDna) {
  const brandName = brandDna.name || 'Your Brand';
  const slug = brandDna.id || 'client-brand';
  const hooks = Array.isArray(brandDna.plainEnglishHooks) && brandDna.plainEnglishHooks.length >= 3
    ? brandDna.plainEnglishHooks
    : [
        `Why teams switch to ${brandName}`,
        `3 mistakes ${brandName} eliminates`,
        `How ${brandName} delivers faster results`,
      ];
  const formats = [
    { id: 'editorial_motion_reel', label: '9:16 Seamless Loop Reel', platforms: ['instagram', 'facebook'] },
    { id: 'editorial_carousel', label: '5-Slide Carousel', platforms: ['instagram', 'linkedin'] },
    { id: 'comparison_vs_card', label: 'Old Way vs New Way Card', platforms: ['instagram', 'facebook'] },
    { id: 'editorial_poster', label: 'High-Contrast Editorial Poster', platforms: ['linkedin', 'facebook'] },
  ];
  const times = ['09:30', '16:30'];
  const startDate = new Date();
  const starterCalendarSlots = [];
  for (let d = 0; d < 7; d += 1) {
    const dt = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate() + d));
    const dateKey = dt.toISOString().slice(0, 10);
    for (let s = 0; s < 2; s += 1) {
      const idx = d * 2 + s;
      const fmt = formats[idx % formats.length];
      starterCalendarSlots.push({
        slotNumber: idx + 1,
        date: dateKey,
        timeUtc: times[s],
        brandId: slug,
        brandName,
        formatId: fmt.id,
        formatLabel: fmt.label,
        suggestedHook: hooks[idx % hooks.length],
        platforms: fmt.platforms,
        potentialScore: 86 + ((idx * 3) % 11),
        status: 'planned',
      });
    }
  }
  const starterSkus = [
    { skuKey: `${slug}_starter`, name: `${brandName} Starter`, price: 49, annualPrice: 490, currency: 'usd', mode: 'subscription', interval: 'month', description: `Essential ${brandName} access for solo operators.` },
    { skuKey: `${slug}_pro`, name: `${brandName} Pro`, price: 149, annualPrice: 1490, currency: 'usd', mode: 'subscription', interval: 'month', description: `Full automation & growth toolkit for growing teams.` },
    { skuKey: `${slug}_enterprise`, name: `${brandName} Enterprise`, price: 399, annualPrice: 3990, currency: 'usd', mode: 'subscription', interval: 'month', description: `Multi-seat governance, priority support, and custom integrations.` },
  ];
  return { starterCalendarSlots, starterSkus };
}

async function sbFetch(cfg, path, options = {}) {
  if (!cfg.enabled) return { ok: false, status: 0, data: null };
  try {
    const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
      ...options,
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, data: { error: err.message } };
  }
}

function getChannelReadiness() {
  const email = Boolean(process.env.RESEND_API_KEY || process.env.SENDGRID_API_KEY);
  const sms = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER);
  const mobilePush = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  return { email, sms, mobilePush, inApp: true };
}

async function sendEmailNotification({ to, subject, html }) {
  if (!to || !EMAIL_RE.test(to)) {
    return { status: 'not_configured', detail: 'Valid recipient email required.' };
  }
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'SentAIent Autopilot <autopilot@sentaient.com>',
          to: [to],
          subject,
          html,
        }),
      });
      const data = await res.json().catch(() => null);
      return { status: res.ok ? 'sent' : 'error', provider: 'resend', httpStatus: res.status, id: data?.id || null };
    } catch (err) {
      return { status: 'error', provider: 'resend', detail: err.message };
    }
  }
  if (process.env.SENDGRID_API_KEY) {
    try {
      const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: to }] }],
          from: { email: 'autopilot@sentaient.com', name: 'SentAIent Autopilot' },
          subject,
          content: [{ type: 'text/html', value: html }],
        }),
      });
      return { status: res.ok ? 'sent' : 'error', provider: 'sendgrid', httpStatus: res.status };
    } catch (err) {
      return { status: 'error', provider: 'sendgrid', detail: err.message };
    }
  }
  return { status: 'not_configured', detail: 'RESEND_API_KEY or SENDGRID_API_KEY not configured on server.' };
}

async function sendSmsNotification({ toPhone, bodyText }) {
  if (!toPhone || !PHONE_RE.test(toPhone)) {
    return { status: 'not_configured', detail: 'Valid E.164 phone number (e.g. +14155551234) required.' };
  }
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !from) {
    return { status: 'not_configured', detail: 'TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM_NUMBER not set.' };
  }
  try {
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ From: from, To: toPhone, Body: bodyText }),
    });
    return { status: res.ok ? 'sent' : 'error', provider: 'twilio', httpStatus: res.status };
  } catch (err) {
    return { status: 'error', provider: 'twilio', detail: err.message };
  }
}

async function sendMobilePush({ tokens, title, body, deepLink, checkinId, horizon }) {
  const validTokens = Array.from(new Set((tokens || []).filter((t) => typeof t === 'string' && t.length > 10)));
  if (!validTokens.length) {
    return { status: 'in_app_only', detail: 'No mobile FCM token registered yet; saved to in-app check-in feed.' };
  }
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return { status: 'in_app_only', detail: 'FIREBASE_SERVICE_ACCOUNT_JSON not configured for native push.' };
  }
  try {
    const { initializeApp, cert, getApps } = require('firebase-admin/app');
    const { getMessaging } = require('firebase-admin/messaging');
    const cred = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    const app =
      getApps().find((a) => a.name === 'netlifyAutopilotPush') ||
      initializeApp({ credential: cert(cred) }, 'netlifyAutopilotPush');
    const res = await getMessaging(app).sendEachForMulticast({
      tokens: validTokens,
      notification: { title, body },
      data: { route: '/autopilot/planner', checkinId, horizon, url: deepLink },
    });
    return {
      status: res.successCount > 0 ? 'sent' : 'error',
      provider: 'fcm',
      successCount: res.successCount,
      failureCount: res.failureCount,
    };
  } catch (err) {
    return { status: 'error', provider: 'fcm', detail: err.message };
  }
}

async function fetchRemoteSecretJson(cfg, objectName) {
  const sbUrl = (
    process.env.AUTOPILOT_LIBRARY_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    cfg?.url ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const sbKey = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();
  const isPlaceholder = /dummy\.supabase\.co|your-project\.supabase\.co|example\.supabase\.co/i.test(sbUrl);
  if (!sbUrl || !sbKey || isPlaceholder) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/${objectName}`, {
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

async function fetchLiveEvalReport(cfg) {
  return fetchRemoteSecretJson(cfg, 'autopilot-eval-report.json');
}

async function fetchLiveHealthStatus(cfg) {
  return fetchRemoteSecretJson(cfg, 'health-incidents.json');
}

async function fetchLiveDailyReportStatus(cfg) {
  return fetchRemoteSecretJson(cfg, 'daily-report-status.json');
}

function normalizeReportingPayload(raw = {}) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const ch = r.channels && typeof r.channels === 'object' ? r.channels : {};
  const sec = r.includeSections && typeof r.includeSections === 'object' ? r.includeSections : {};
  const clampN = (v, lo, hi, fb) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.round(n))) : fb;
  };
  const emails = Array.from(
    new Set(
      (Array.isArray(r.emails) ? r.emails : typeof r.emails === 'string' ? r.emails.split(/[,;\n]+/) : [])
        .map((s) => String(s || '').trim().toLowerCase())
        .filter((s) => EMAIL_RE.test(s))
    )
  ).slice(0, 10);
  const smsNumbers = Array.from(
    new Set(
      (Array.isArray(r.smsNumbers) ? r.smsNumbers : typeof r.smsNumbers === 'string' ? r.smsNumbers.split(/[,;\n]+/) : [])
        .map((s) => String(s || '').replace(/[\s()-]/g, '').trim())
        .filter((s) => PHONE_RE.test(s))
        .map((s) => (s.startsWith('+') ? s : `+${s}`))
    )
  ).slice(0, 10);
  const telegramChatIds = Array.from(
    new Set(
      (Array.isArray(r.telegramChatIds) ? r.telegramChatIds : typeof r.telegramChatIds === 'string' ? r.telegramChatIds.split(/[,;\n]+/) : [])
        .map((s) => String(s || '').trim())
        .filter((s) => /^-?\d{5,20}$/.test(s))
    )
  ).slice(0, 5);
  const safeHttps = (v) => {
    const s = String(v || '').trim();
    return /^https:\/\/[^\s]+$/i.test(s) ? s.slice(0, 400) : '';
  };
  const validFreq = new Set(['daily', 'twice_daily', 'weekly']);
  let tz = 'America/Los_Angeles';
  try {
    if (r.timezone) {
      new Intl.DateTimeFormat('en-US', { timeZone: String(r.timezone) });
      tz = String(r.timezone);
    }
  } catch {
    tz = 'America/Los_Angeles';
  }
  return {
    enabled: r.enabled !== false,
    frequency: validFreq.has(String(r.frequency || '').toLowerCase()) ? String(r.frequency).toLowerCase() : 'daily',
    deliveryHour: clampN(r.deliveryHour, 0, 23, 19),
    deliveryMinute: clampN(r.deliveryMinute, 0, 59, 0),
    timezone: tz,
    channels: {
      telegram: ch.telegram !== undefined ? Boolean(ch.telegram) : true,
      email: ch.email !== undefined ? Boolean(ch.email) : true,
      sms: ch.sms !== undefined ? Boolean(ch.sms) : false,
      slack: ch.slack !== undefined ? Boolean(ch.slack) : false,
      discord: ch.discord !== undefined ? Boolean(ch.discord) : false,
    },
    emails,
    smsNumbers,
    telegramChatIds,
    slackWebhookUrl: safeHttps(r.slackWebhookUrl),
    discordWebhookUrl: safeHttps(r.discordWebhookUrl),
    includeSections: {
      executiveSummary: sec.executiveSummary !== false,
      titleAndSubtitleAnalysis: sec.titleAndSubtitleAnalysis !== false,
      textAndHashtagAnalysis: sec.textAndHashtagAnalysis !== false,
      visualsAndFormats: sec.visualsAndFormats !== false,
      alternativesAudit: sec.alternativesAudit !== false,
      healthAndSelfHealing: sec.healthAndSelfHealing !== false,
      nextDayRecommendations: sec.nextDayRecommendations !== false,
    },
  };
}

exports.handler = async (event) => {
  const secHeaders = getSecurityHeaders(event, { allowPublicEmbeds: true, methods: 'GET, POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: secHeaders, body: '' };
  }

  const clientIp = getClientIp(event);
  const preAuth = await verifyBearerAuth(event);
  const rl = await checkDistributedRateLimit(`autopilot-planner:${preAuth.uid || clientIp}`, {
    maxRequests: 45,
    windowMs: 60_000,
    tier: preAuth.isAdmin ? 'Admin' : preAuth.authenticated ? 'Pro Stack' : 'Explorer',
  });
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...secHeaders, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Too many requests. Please wait a moment.' }),
    };
  }

  const cfg = getSupabaseServiceConfig();
  const channelsReady = getChannelReadiness();

  if (event.httpMethod === 'GET') {
    if (!cfg.enabled) {
      const [liveEvalReport, liveHealthStatus] = await Promise.all([
        fetchLiveEvalReport(cfg),
        fetchLiveHealthStatus(cfg),
      ]);
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify({
          ok: true,
          isAdmin: Boolean(preAuth.isAdmin),
          demoMode: !preAuth.isAdmin,
          supabaseConnected: false,
          channelsReady,
          plans: [],
          checkins: [],
          prefs: null,
          remoteRuns: [],
          rules: [],
          brandProfiles: [],
          approvalQueue: [],
          evalReport: liveEvalReport,
          healthStatus: liveHealthStatus,
        }),
      };
    }

    const [plansRes, checkinsRes, prefsRes, runsRes, rulesRes, brandsRes, approvalsRes, liveEvalReport, liveHealthStatus] = await Promise.all([
      sbFetch(cfg, 'autopilot_content_plans?select=*&order=created_at.desc&limit=12'),
      sbFetch(cfg, 'autopilot_checkin_prompts?select=*&order=created_at.desc&limit=10'),
      preAuth.isAdmin
        ? sbFetch(cfg, 'autopilot_notification_prefs?id=eq.owner_default&select=*&limit=1')
        : Promise.resolve({ data: [] }),
      sbFetch(cfg, 'autopilot_content?select=id,timestamp,brand_name,title,platform,status,overall_score,details&order=created_at.desc&limit=80'),
      sbFetch(cfg, 'autopilot_content_rules?select=*&order=priority.desc&limit=100'),
      sbFetch(cfg, 'autopilot_brand_profiles?select=*&order=id.asc&limit=50'),
      sbFetch(cfg, 'autopilot_approval_queue?select=*&order=created_at.desc&limit=40'),
      fetchLiveEvalReport(cfg),
      fetchLiveHealthStatus(cfg),
    ]);

    const sanitizeBrandProfileForDemo = (bp) => {
      if (preAuth.isAdmin || !bp || typeof bp !== 'object') return bp;
      const approvalPolicy = bp.approval_policy && typeof bp.approval_policy === 'object'
        ? { ...bp.approval_policy, email: '', phone: '' }
        : bp.approval_policy;
      return {
        ...bp,
        approval_policy: approvalPolicy,
      };
    };

    const rawBrands = Array.isArray(brandsRes.data) ? brandsRes.data : [];

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        isAdmin: Boolean(preAuth.isAdmin),
        demoMode: !preAuth.isAdmin,
        supabaseConnected: true,
        channelsReady,
        plans: Array.isArray(plansRes.data) ? plansRes.data : [],
        checkins: Array.isArray(checkinsRes.data) ? checkinsRes.data : [],
        prefs: preAuth.isAdmin && Array.isArray(prefsRes.data) ? prefsRes.data[0] || null : null,
        remoteRuns: Array.isArray(runsRes.data) ? runsRes.data : [],
        rules: Array.isArray(rulesRes.data) ? rulesRes.data : [],
        brandProfiles: rawBrands.map(sanitizeBrandProfileForDemo),
        approvalQueue: Array.isArray(approvalsRes.data) ? approvalsRes.data : [],
        evalReport: liveEvalReport,
        healthStatus: liveHealthStatus,
        dailyReportStatus: await fetchLiveDailyReportStatus(cfg),
      }),
    };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
  }

  const parsed = parseJsonBody(event, 200_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers: secHeaders, body: JSON.stringify({ ok: false, error: parsed.error }) };
  }

  const body = parsed.data || {};
  const action = String(body.action || '').trim();

  // Hard server-side Preview / No-AI guard for Google Play & App Store demo reviewers
  // and unsubscribed preview users (lets them explore the full UI with zero AI/LLM processing or live external sends).
  const isPreviewHeader = String(event.headers?.['x-autopilot-preview-mode'] || event.headers?.['X-Autopilot-Preview-Mode'] || '').toLowerCase() === 'true';
  const isDemoUser =
    preAuth.authenticated &&
    (String(preAuth.email || '').toLowerCase() === 'review-demo@sentaient.com' ||
      preAuth.user?.app_metadata?.ai_processing_disabled === true ||
      preAuth.user?.app_metadata?.preview_only === true);
  const READ_ONLY_ACTIONS = new Set(['get_schedule_config', 'get_brand_profile_kits', 'list_content_library']);
  if ((isPreviewHeader || isDemoUser) && !READ_ONLY_ACTIONS.has(action)) {
    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        previewOnly: true,
        aiBlocked: true,
        action,
        message:
          'Preview Mode: Explore the full Autopilot Studio interface freely. Upgrade to an active subscription to unlock AI/LLM processing and live publishing.',
      }),
    };
  }

  // Hard server-side Admin-Only gate for all SentAIent mutating, routing, discovery & publishing actions
  const ADMIN_ONLY_ACTIONS = new Set([
    'save_plan',
    'save_prefs',
    'send_checkin_prompt',
    'dismiss_checkin',
    'save_rules',
    'save_brand_profile',
    'decide_approval',
    'discover_meta_accounts',
    'save_brand_accounts',
    'save_schedule_config',
    'trigger_publish_now',
    'save_brand_profile_kit',
    'sync_social_profile',
    'update_content_item_meta',
    'run_analytics_sync',
  ]);
  if (ADMIN_ONLY_ACTIONS.has(action) && !preAuth.isAdmin) {
    return {
      statusCode: 403,
      headers: secHeaders,
      body: JSON.stringify({
        ok: false,
        adminRequired: true,
        action,
        error: 'Admin access required to control SentAIent AutoPilot settings, content creation, and publishing.',
      }),
    };
  }

  if (action === 'save_plan') {
    const horizon = VALID_HORIZONS.has(body.horizon) ? body.horizon : 'week';
    const daysCount = Math.max(1, Math.min(60, Number(body.daysCount) || 7));
    const title = sanitizePromptInput(String(body.title || `Autopilot ${horizon} plan (${daysCount}d)`), 160);
    const selectedOptions = Array.isArray(body.selectedOptions) ? body.selectedOptions.slice(0, 12) : [];
    const scheduleSlots = Array.isArray(body.scheduleSlots) ? body.scheduleSlots.slice(0, 120) : [];
    const checkinId = body.checkinId ? sanitizePromptInput(String(body.checkinId), 64) : null;
    const planId = sanitizePromptInput(String(body.id || `plan_${Date.now().toString(36)}`), 64);

    if (!scheduleSlots.length) {
      return {
        statusCode: 400,
        headers: secHeaders,
        body: JSON.stringify({ ok: false, error: 'scheduleSlots must include at least 1 planned slot.' }),
      };
    }

    const planPayload = {
      id: planId,
      horizon,
      days_count: daysCount,
      title,
      status: 'approved',
      checkin_id: checkinId,
      selected_options: selectedOptions,
      schedule_slots: scheduleSlots,
      created_by: preAuth.authenticated ? preAuth.email : 'owner',
      updated_at: new Date().toISOString(),
    };

    let persisted = false;
    if (cfg.enabled) {
      const saveRes = await sbFetch(cfg, 'autopilot_content_plans', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(planPayload),
      });
      persisted = saveRes.ok;

      if (checkinId) {
        await sbFetch(cfg, `autopilot_checkin_prompts?id=eq.${encodeURIComponent(checkinId)}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'planned', updated_at: new Date().toISOString() }),
        });
      }
    }

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({ ok: true, persisted, plan: planPayload }),
    };
  }

  if (action === 'save_prefs') {
    const email = body.email ? String(body.email).trim() : null;
    const phone = body.phone ? String(body.phone).trim().replace(/[\s()-]/g, '') : null;
    if (email && !EMAIL_RE.test(email)) {
      return { statusCode: 400, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Invalid email address.' }) };
    }
    if (phone && !PHONE_RE.test(phone)) {
      return {
        statusCode: 400,
        headers: secHeaders,
        body: JSON.stringify({ ok: false, error: 'Invalid phone format. Use E.164 like +14155551234.' }),
      };
    }

    const prefPayload = {
      id: 'owner_default',
      email,
      phone,
      email_enabled: body.emailEnabled !== false,
      sms_enabled: body.smsEnabled !== false,
      mobile_push_enabled: body.mobilePushEnabled !== false,
      in_app_enabled: body.inAppEnabled !== false,
      default_horizon: VALID_HORIZONS.has(body.defaultHorizon) ? body.defaultHorizon : 'week',
      cadence: VALID_CADENCES.has(body.cadence) ? body.cadence : 'daily_morning',
      ...(body.fcmToken ? { fcm_token: sanitizePromptInput(String(body.fcmToken), 512) } : {}),
      updated_at: new Date().toISOString(),
    };

    let persisted = false;
    if (cfg.enabled) {
      const res = await sbFetch(cfg, 'autopilot_notification_prefs', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(prefPayload),
      });
      persisted = res.ok;
    }

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({ ok: true, persisted, prefs: prefPayload, channelsReady }),
    };
  }

  if (action === 'send_checkin_prompt') {
    const horizon = VALID_HORIZONS.has(body.horizon) ? body.horizon : 'week';
    const channels = Array.isArray(body.channels)
      ? body.channels.map((c) => String(c).toLowerCase())
      : ['email', 'sms', 'mobile'];
    const checkinId = `chk_${Date.now().toString(36)}`;
    const deepLink = `https://sentaient.com/autopilot/planner?checkin=${encodeURIComponent(checkinId)}&horizon=${horizon}`;
    const topRecs = Array.isArray(body.topRecommendations) ? body.topRecommendations.slice(0, 3) : [];
    const summaryText = sanitizePromptInput(
      String(body.trailingSummary || 'Review top highest-potential SentAIent apps and schedule your next plan.'),
      280
    );

    let savedPrefs = null;
    if (cfg.enabled) {
      const pRes = await sbFetch(cfg, 'autopilot_notification_prefs?id=eq.owner_default&select=*&limit=1');
      if (Array.isArray(pRes.data)) savedPrefs = pRes.data[0] || null;
    }

    const toEmail = body.email || savedPrefs?.email || process.env.AUTOPILOT_NOTIFY_EMAIL || null;
    const toPhone = body.phone || savedPrefs?.phone || process.env.AUTOPILOT_NOTIFY_PHONE || null;
    const fcmTokens = [
      body.fcmToken,
      savedPrefs?.fcm_token,
      ...String(process.env.AUTOPILOT_FCM_TOKENS || '').split(',').map((s) => s.trim()),
    ].filter(Boolean);

    const delivery = {};
    const title = `Autopilot Check-In: Plan Your Next ${horizon === 'day' ? 'Day' : horizon === 'month' ? 'Month' : 'Week'}`;
    const topLine = topRecs[0]
      ? `${topRecs[0].brandName} (${topRecs[0].formatLabel}, score ${topRecs[0].potentialScore}/99)`
      : 'SentAIent Ecosystem Top Pick';

    if (channels.includes('mobile') || channels.includes('in_app')) {
      if (cfg.enabled) {
        await sbFetch(cfg, 'autopilot_checkin_prompts', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({
            id: checkinId,
            horizon,
            title,
            summary: `${topLine} — ${summaryText}`,
            deep_link: deepLink,
            status: 'pending',
            recommendations: topRecs,
            trailing_summary: { summaryText },
          }),
        });
      }
      delivery.mobile = await sendMobilePush({
        tokens: fcmTokens,
        title,
        body: `Top pick: ${topLine}. Tap to open Content Planner & Calendar.`,
        deepLink,
        checkinId,
        horizon,
      });
    }

    if (channels.includes('email')) {
      const listHtml = topRecs
        .map((r) => `<li><strong>${r.brandName}</strong> — ${r.formatLabel} (${r.potentialScore}/99): ${r.suggestedHook}</li>`)
        .join('');
      delivery.email = await sendEmailNotification({
        to: toEmail,
        subject: title,
        html: `<div style="font-family:Inter,Arial,sans-serif;padding:20px;background:#0f172a;color:#e2e8f0;border-radius:12px;"><h2>${title}</h2><p>${summaryText}</p><ol>${listHtml}</ol><p><a href="${deepLink}" style="color:#38bdf8;font-weight:700;">Open Content Planner &amp; Calendar →</a></p></div>`,
      });
    }

    if (channels.includes('sms')) {
      delivery.sms = await sendSmsNotification({
        toPhone,
        bodyText: `SentAIent Autopilot: Top pick ${topLine}. Open your Day/Week/Month planner & calendar: ${deepLink}`,
      });
    }

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        checkinId,
        deepLink,
        channelsReady,
        delivery,
      }),
    };
  }

  if (action === 'dismiss_checkin') {
    const checkinId = body.checkinId ? sanitizePromptInput(String(body.checkinId), 64) : null;
    const status = body.status === 'planned' || body.status === 'opened' ? body.status : 'dismissed';
    if (cfg.enabled && checkinId) {
      await sbFetch(cfg, `autopilot_checkin_prompts?id=eq.${encodeURIComponent(checkinId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
      });
    }
    return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, checkinId, status }) };
  }

  if (action === 'save_rules') {
    const rules = Array.isArray(body.rules) ? body.rules.slice(0, 100) : [];
    const nowIso = new Date().toISOString();
    const rows = rules
      .filter((r) => r && r.id && r.name)
      .map((r) => ({
        id: sanitizePromptInput(String(r.id), 80),
        name: sanitizePromptInput(String(r.name), 160),
        description: sanitizePromptInput(String(r.description || ''), 400),
        category: sanitizePromptInput(String(r.category || 'prompt_instruction'), 48),
        severity: sanitizePromptInput(String(r.severity || 'medium'), 24),
        enabled: r.enabled !== false,
        priority: Math.max(0, Math.min(100, Number(r.priority) || 50)),
        conditions: Array.isArray(r.conditions) ? r.conditions.slice(0, 12) : [],
        actions: r.actions && typeof r.actions === 'object' ? r.actions : {},
        updated_at: nowIso,
      }));

    let persisted = false;
    if (cfg.enabled && rows.length > 0) {
      const saveRes = await sbFetch(cfg, 'autopilot_content_rules', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(rows),
      });
      persisted = saveRes.ok;
    }

    return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, persisted, count: rows.length }) };
  }

  if (action === 'save_brand_profile') {
    const p = body.profile || {};
    const id = sanitizePromptInput(String(p.id || ''), 64).toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const name = sanitizePromptInput(String(p.name || ''), 120);
    if (!id || !name) {
      return { statusCode: 400, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Brand id and name are required.' }) };
    }

    const row = {
      id,
      name,
      client_type: p.clientType === 'client' ? 'client' : 'internal',
      risk_tier: ['low', 'medium', 'high'].includes(p.riskTier) ? p.riskTier : 'low',
      audience_segment: sanitizePromptInput(String(p.audienceSegment || 'b2b_executive'), 48),
      web_url: sanitizePromptInput(String(p.webUrl || 'https://sentaient.com'), 400),
      category: sanitizePromptInput(String(p.category || ''), 120),
      theme: p.theme && typeof p.theme === 'object' ? p.theme : {},
      assets: p.assets && typeof p.assets === 'object' ? p.assets : {},
      verified_offers: Array.isArray(p.verifiedOffers) ? p.verifiedOffers.slice(0, 20) : [],
      approved_facts: Array.isArray(p.approvedFacts) ? p.approvedFacts.slice(0, 25) : [],
      approved_ctas: Array.isArray(p.approvedCtas) ? p.approvedCtas.slice(0, 15) : [],
      forbidden_claims: Array.isArray(p.forbiddenClaims) ? p.forbiddenClaims.slice(0, 40) : [],
      voice_guidelines: sanitizePromptInput(String(p.voiceGuidelines || ''), 600),
      hashtags: Array.isArray(p.hashtags) ? p.hashtags.slice(0, 15) : [],
      approval_policy: p.approvalPolicy && typeof p.approvalPolicy === 'object' ? p.approvalPolicy : {},
      updated_at: new Date().toISOString(),
    };

    let persisted = false;
    if (cfg.enabled) {
      const res = await sbFetch(cfg, 'autopilot_brand_profiles', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(row),
      });
      persisted = res.ok;
    }

    return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, persisted, profile: p }) };
  }

  if (action === 'decide_approval') {
    const itemId = sanitizePromptInput(String(body.id || ''), 80);
    const decision = ['approved', 'rejected', 'revision_requested'].includes(body.decision)
      ? body.decision
      : 'approved';
    if (!itemId) {
      return { statusCode: 400, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Approval item id is required.' }) };
    }
    const patch = {
      status: decision,
      approver_note: sanitizePromptInput(String(body.note || ''), 500),
      decided_by: preAuth.authenticated ? preAuth.email : 'owner',
      ...(body.editedCopy ? { copy_payload: body.editedCopy } : {}),
      updated_at: new Date().toISOString(),
    };
    let persisted = false;
    if (cfg.enabled) {
      const res = await sbFetch(cfg, `autopilot_approval_queue?id=eq.${encodeURIComponent(itemId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      persisted = res.ok;
    }
    return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, persisted, id: itemId, status: decision }) };
  }

  if (action === 'discover_meta_accounts') {
    const metaToken = (
      process.env.META_PAGE_ACCESS_TOKEN ||
      process.env.FACEBOOK_PAGE_ACCESS_TOKEN ||
      process.env.META_ACCESS_TOKEN ||
      ''
    ).trim();
    const graphVersion = 'v21.0';

    if (!metaToken) {
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify({
          ok: true,
          live: false,
          graphVersion,
          pages: [],
          instagramAccounts: [],
          hint: 'META_PAGE_ACCESS_TOKEN is not set in Netlify env vars. Showing synced snapshot — run `npm --prefix autopilot/publisher run meta:accounts -- --sync` locally to refresh.',
        }),
      };
    }

    const pages = [];
    const igMap = new Map();
    const warnings = [];

    try {
      const pRes = await fetch(
        `https://graph.facebook.com/${graphVersion}/me/accounts?fields=id,name,instagram_business_account{id,username,name}&limit=100&access_token=${encodeURIComponent(metaToken)}`
      );
      const pData = await pRes.json().catch(() => null);
      if (pRes.ok && Array.isArray(pData?.data)) {
        for (const p of pData.data) {
          const ig = p.instagram_business_account || null;
          pages.push({
            id: String(p.id),
            name: String(p.name || p.id),
            linkedInstagramId: ig?.id ? String(ig.id) : null,
            linkedInstagramUsername: ig?.username ? String(ig.username) : null,
          });
          if (ig?.id) {
            igMap.set(String(ig.id), {
              id: String(ig.id),
              username: ig.username ? String(ig.username) : null,
              name: ig.name ? String(ig.name) : null,
              source: 'page_link',
              verified: true,
            });
          }
        }
      } else {
        warnings.push(pData?.error?.message || `Pages query HTTP ${pRes.status}`);
      }
    } catch (err) {
      warnings.push(`Pages query error: ${err.message}`);
    }

    try {
      const aRes = await fetch(
        `https://graph.facebook.com/${graphVersion}/me/assigned_instagram_accounts?fields=id,username,name&limit=100&access_token=${encodeURIComponent(metaToken)}`
      );
      const aData = await aRes.json().catch(() => null);
      if (aRes.ok && Array.isArray(aData?.data)) {
        for (const ig of aData.data) {
          const id = String(ig.id);
          const prev = igMap.get(id);
          igMap.set(id, {
            id,
            username: ig.username ? String(ig.username) : (prev?.username || null),
            name: ig.name ? String(ig.name) : (prev?.name || null),
            source: prev ? `${prev.source}+assigned` : 'assigned',
            verified: true,
          });
        }
      } else if (aData?.error?.message) {
        warnings.push(aData.error.message);
      }
    } catch (err) {
      warnings.push(`Assigned IG query error: ${err.message}`);
    }

    const instagramAccounts = [...igMap.values()].sort((a, b) =>
      String(a.username || a.id).localeCompare(String(b.username || b.id))
    );

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        live: true,
        generatedAt: new Date().toISOString(),
        graphVersion,
        pages,
        instagramAccounts,
        warnings,
      }),
    };
  }

  if (action === 'save_brand_accounts') {
    const raw = body.config;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return {
        statusCode: 400,
        headers: secHeaders,
        body: JSON.stringify({ ok: false, error: 'Invalid brand accounts config object.' }),
      };
    }

    const cleanIdList = (list) =>
      [...new Set((Array.isArray(list) ? list : String(list || '').split(',')).map((s) => sanitizePromptInput(String(s || ''), 120).trim()).filter(Boolean))].slice(0, 50);

    const g = raw.globalDefaults && typeof raw.globalDefaults === 'object' ? raw.globalDefaults : {};
    const sanitizedGlobal = {
      facebookPageIds: cleanIdList(g.facebookPageIds),
      instagramAlwaysPublishIds: cleanIdList(g.instagramAlwaysPublishIds),
      instagramAlwaysCrosspost: g.instagramAlwaysCrosspost !== false,
    };

    const sanitizedBrands = {};
    const brandsIn = raw.brands && typeof raw.brands === 'object' && !Array.isArray(raw.brands) ? raw.brands : {};
    for (const [k, v] of Object.entries(brandsIn).slice(0, 100)) {
      const slug = sanitizePromptInput(String(k || ''), 64).toLowerCase().replace(/[^a-z0-9_-]/g, '');
      if (!slug || !v || typeof v !== 'object') continue;
      sanitizedBrands[slug] = {
        instagramAccountIds: cleanIdList(v.instagramAccountIds),
        handles: cleanIdList(v.handles),
        ...(cleanIdList(v.facebookPageIds).length > 0 ? { facebookPageIds: cleanIdList(v.facebookPageIds) } : {}),
        ...(v.linkedinAuthorUrn ? { linkedinAuthorUrn: sanitizePromptInput(String(v.linkedinAuthorUrn), 120).trim() } : {}),
        ...(cleanIdList(v.telegramChatIds).length > 0 ? { telegramChatIds: cleanIdList(v.telegramChatIds) } : {}),
        ...(typeof v.alsoPostToDefault === 'boolean' ? { alsoPostToDefault: v.alsoPostToDefault } : {}),
      };
    }

    const normalized = {
      version: sanitizePromptInput(String(raw.version || '1.0.0'), 24),
      updatedAt: new Date().toISOString(),
      globalDefaults: sanitizedGlobal,
      brands: sanitizedBrands,
    };

    const sbUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.AUTOPILOT_LIBRARY_SUPABASE_URL || process.env.VITE_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    const isPlaceholder = /dummy\.supabase\.co|your-project\.supabase\.co|example\.supabase\.co/i.test(sbUrl);
    let persisted = false;
    let storageError = null;

    if (sbUrl && sbKey && !isPlaceholder) {
      const headers = {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
      };
      const payload = JSON.stringify(normalized, null, 2);
      try {
        let putRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/brand-accounts.json`, {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type': 'application/json',
            'x-upsert': 'true',
          },
          body: payload,
        });
        if (putRes.status === 404 || putRes.status === 400) {
          // Ensure private bucket exists then retry once
          await fetch(`${sbUrl}/storage/v1/bucket`, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: 'autopilot-secrets', name: 'autopilot-secrets', public: false }),
          }).catch(() => null);
          putRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/brand-accounts.json`, {
            method: 'POST',
            headers: {
              ...headers,
              'Content-Type': 'application/json',
              'x-upsert': 'true',
            },
            body: payload,
          });
        }
        persisted = putRes.ok;
        if (!putRes.ok) {
          const errTxt = await putRes.text().catch(() => '');
          storageError = `Supabase Storage HTTP ${putRes.status}${errTxt ? `: ${errTxt.slice(0, 180)}` : ''}`;
        }
      } catch (err) {
        storageError = err.message;
      }
    }

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        persisted,
        storage: persisted ? 'supabase:autopilot-secrets/brand-accounts.json' : 'local_only',
        ...(storageError ? { warning: storageError } : {}),
        config: normalized,
      }),
    };
  }

  if (action === 'get_schedule_config') {
    const defaultCfg = {
      version: '1.0.0',
      enabled: true,
      timezone: 'America/Los_Angeles',
      daytimeWindow: { enabled: true, startHour: 5, startMinute: 0, endHour: 23, endMinute: 0, intervalMinutes: 60 },
      overnightSlots: ['02:00'],
      activeDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      slotToleranceMinutes: 14,
      maxPostsPer24h: 18,
      minCooldownMinutes: 50,
      platformSafeLimits: {
        linkedin: { maxPer24h: 2, absoluteHardMax: 3, minCooldownMinutes: 360, sameBrandCooldownHours: 48 },
        facebook: { maxPer24h: 6, absoluteHardMax: 10, minCooldownMinutes: 120, sameBrandCooldownHours: 12 },
        instagramCentral: { maxFeedPer24h: 4, maxStoriesPer24h: 8, maxReelsPer24h: 2, maxTotalPer24h: 12, absoluteHardMaxTotal: 20, minFeedCooldownMinutes: 180 },
        instagramPerAccount: { maxFeedPer24h: 2, maxStoriesPer24h: 4, maxReelsPer24h: 1, maxTotalPer24h: 6, absoluteHardMaxTotal: 10, minFeedCooldownMinutes: 240 },
        x: { maxPer24h: 10, absoluteHardMax: 15, minCooldownMinutes: 90 },
        tiktok: { maxPer24h: 3, absoluteHardMax: 6, minCooldownMinutes: 240 },
        youtube: { maxPer24h: 3, absoluteHardMax: 5, minCooldownMinutes: 360 },
        bluesky: { maxPer24h: 12, absoluteHardMax: 20, minCooldownMinutes: 60 },
        telegram: { maxPer24h: 24, absoluteHardMax: 48, minCooldownMinutes: 30 },
      },
      minQualityScore: 80,
      platforms: ['instagram', 'facebook', 'linkedin', 'telegram'],
      platformRules: {
        pairFacebookAndInstagram: true,
        linkedinOnlyUnlessVisualSuitable: true,
        enforceBrandIntegrityGate: true,
        instagramPlacements: ['post', 'story'],
        instagramStoryFormat: 'image',
      },
      contentMix: {
        mode: 'hybrid',
        newContentEveryNPosts: 3,
        tierOrder: 'highest_first',
        lowestTierThreshold: 80,
        lowestTierFloor: 70,
        allowLowestTier: false,
        notifyBeforeLowestTier: true,
        lowestTierNotifiedAt: null,
      },
      creativeControls: {
        enabledArchetypes: [
          'cinematic_action_poster',
          'game_hud_keyart',
          'editorial_magazine_cover',
          'editorial_ivory_magazine',
          'swiss_color_flood',
          'sculptural_data_poster',
          'split_editorial_diptych',
          'monolith_hardware_frame',
          'bold_manifesto_quote',
        ],
        defaultPostFormat: 'auto',
        antiRepeatWindow: 3,
        alternateLightDarkPolarity: true,
        carouselSlideCount: 5,
        includeReelVoiceover: true,
        voicePersona: 'Aoede',
        aiCreativeDirector: true,
        creativityTemperature: 0.45,
        maxHashtags: 4,
        emojiPolicy: 'minimal',
        ctaStyle: 'brand_url',
        stripUnverifiedFreeClaims: true,
        appendUtmTracking: true,
        visualQaMinScore: 88,
        autoRetryOnQaFail: true,
      },
      publishingControls: {
        approvalMode: 'auto_publish',
        publisherTransport: 'direct_first',
        crosspostDefaultIgAccounts: true,
        reelShareToFeedMode: 'auto_clean_grid',
        autoRespondComments: true,
        autoRunPerformanceEval: true,
        alertChannels: ['telegram', 'email', 'sms'],
      },
      brandBlacklist: [],
      pausedUntil: null,
    };
    const sbUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.AUTOPILOT_LIBRARY_SUPABASE_URL || process.env.VITE_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    const isPlaceholder = /dummy\.supabase\.co|your-project\.supabase\.co|example\.supabase\.co/i.test(sbUrl);
    if (sbUrl && sbKey && !isPlaceholder) {
      try {
        const res = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/schedule-config.json`, {
          headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
        });
        if (res.ok) {
          const remote = await res.json().catch(() => null);
          if (remote && typeof remote === 'object') {
            return {
              statusCode: 200,
              headers: secHeaders,
              body: JSON.stringify({
                ok: true,
                readOnly: !preAuth.isAdmin,
                source: 'supabase',
                config: {
                  ...defaultCfg,
                  ...remote,
                  daytimeWindow: { ...defaultCfg.daytimeWindow, ...(remote.daytimeWindow || {}) },
                  platformRules: { ...defaultCfg.platformRules, ...(remote.platformRules || {}) },
                  contentMix: { ...defaultCfg.contentMix, ...(remote.contentMix || {}) },
                  creativeControls: { ...defaultCfg.creativeControls, ...(remote.creativeControls || {}) },
                  publishingControls: { ...defaultCfg.publishingControls, ...(remote.publishingControls || {}) },
                },
              }),
            };
          }
        }
      } catch {
        // Fallback to default config
      }
    }
    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({ ok: true, readOnly: !preAuth.isAdmin, source: 'default', config: defaultCfg }),
    };
  }

  if (action === 'save_schedule_config') {
    const raw = body.config;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return {
        statusCode: 400,
        headers: secHeaders,
        body: JSON.stringify({ ok: false, error: 'Invalid schedule config object.' }),
      };
    }

    const clamp = (v, min, max, fb) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fb;
    };
    const timeRe = /^([01]\d|2[0-3]):([0-5]\d)$/;
    const validDays = new Set(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
    const validPlatforms = new Set(['instagram', 'facebook', 'linkedin', 'telegram', 'tiktok', 'x', 'bluesky', 'youtube']);

    let timezone = sanitizePromptInput(String(raw.timezone || 'America/Los_Angeles'), 64).trim();
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    } catch {
      timezone = 'America/Los_Angeles';
    }

    const dw = raw.daytimeWindow && typeof raw.daytimeWindow === 'object' ? raw.daytimeWindow : {};
    const pr = raw.platformRules && typeof raw.platformRules === 'object' ? raw.platformRules : {};
    const validIgPlacements = new Set(['post', 'story', 'reel']);
    const igPlacementsRaw = Array.isArray(pr.instagramPlacements)
      ? pr.instagramPlacements
      : typeof pr.instagramPlacements === 'string'
      ? pr.instagramPlacements.split(/[,;\s]+/)
      : [];
    const igPlacements = [...new Set(igPlacementsRaw.map((p) => String(p || '').toLowerCase().trim()).filter((p) => validIgPlacements.has(p)))];
    const igStoryFormat = String(pr.instagramStoryFormat || '').toLowerCase() === 'video' ? 'video' : 'image';
    const cm = raw.contentMix && typeof raw.contentMix === 'object' ? raw.contentMix : {};
    const validMixModes = new Set(['hybrid', 'library_only', 'new_only']);
    const mixMode = validMixModes.has(String(cm.mode || '').toLowerCase().trim())
      ? String(cm.mode).toLowerCase().trim()
      : 'hybrid';
    const lowestTierThreshold = clamp(cm.lowestTierThreshold, 75, 95, 80);
    const lowestTierFloor = clamp(cm.lowestTierFloor, 60, lowestTierThreshold - 1, Math.min(70, lowestTierThreshold - 1));
    let lowestTierNotifiedAt = null;
    if (cm.lowestTierNotifiedAt) {
      const nDt = new Date(cm.lowestTierNotifiedAt);
      if (!Number.isNaN(nDt.getTime())) lowestTierNotifiedAt = nDt.toISOString();
    }
    const overnightSlots = [...new Set((Array.isArray(raw.overnightSlots) ? raw.overnightSlots : ['02:00']).map((s) => String(s || '').trim()).filter((s) => timeRe.test(s)))].sort().slice(0, 24);
    const activeDays = [...new Set((Array.isArray(raw.activeDays) ? raw.activeDays : ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']).map((d) => String(d || '').toLowerCase().slice(0, 3)).filter((d) => validDays.has(d)))];
    const platforms = [...new Set((Array.isArray(raw.platforms) ? raw.platforms : ['instagram', 'facebook', 'linkedin', 'telegram']).map((p) => String(p || '').toLowerCase().trim()).filter((p) => validPlatforms.has(p)))];
    const brandBlacklist = [...new Set((Array.isArray(raw.brandBlacklist) ? raw.brandBlacklist : []).map((b) => sanitizePromptInput(String(b || ''), 64).toLowerCase().replace(/[^a-z0-9_-]/g, '')).filter(Boolean))].slice(0, 50);

    let pausedUntil = null;
    if (raw.pausedUntil) {
      const dt = new Date(raw.pausedUntil);
      if (!Number.isNaN(dt.getTime())) pausedUntil = dt.toISOString();
    }

    const normalized = {
      version: '1.0.0',
      updatedAt: new Date().toISOString(),
      enabled: raw.enabled !== false,
      timezone,
      daytimeWindow: {
        enabled: dw.enabled !== false,
        startHour: clamp(dw.startHour, 0, 23, 5),
        startMinute: clamp(dw.startMinute, 0, 59, 0),
        endHour: clamp(dw.endHour, 0, 23, 23),
        endMinute: clamp(dw.endMinute, 0, 59, 0),
        intervalMinutes: clamp(dw.intervalMinutes, 15, 360, 60),
      },
      overnightSlots,
      activeDays: activeDays.length > 0 ? activeDays : ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      slotToleranceMinutes: clamp(raw.slotToleranceMinutes, 5, 29, 14),
      maxPostsPer24h: clamp(raw.maxPostsPer24h, 1, 24, 18),
      minCooldownMinutes: clamp(raw.minCooldownMinutes, 20, 240, 50),
      platformSafeLimits: (() => {
        const pl = raw.platformSafeLimits && typeof raw.platformSafeLimits === 'object' ? raw.platformSafeLimits : {};
        const li = pl.linkedin || {};
        const fb = pl.facebook || {};
        const igC = pl.instagramCentral || {};
        const igA = pl.instagramPerAccount || {};
        const x = pl.x || {};
        const tt = pl.tiktok || {};
        const yt = pl.youtube || {};
        const bs = pl.bluesky || {};
        const tg = pl.telegram || {};
        const igCTotal = clamp(igC.maxTotalPer24h, 1, 20, 12);
        const igATotal = clamp(igA.maxTotalPer24h, 1, 10, 6);
        return {
          linkedin: { maxPer24h: clamp(li.maxPer24h, 0, 3, 2), absoluteHardMax: 3, minCooldownMinutes: clamp(li.minCooldownMinutes, 60, 1440, 360), sameBrandCooldownHours: clamp(li.sameBrandCooldownHours, 12, 168, 48) },
          facebook: { maxPer24h: clamp(fb.maxPer24h, 0, 10, 6), absoluteHardMax: 10, minCooldownMinutes: clamp(fb.minCooldownMinutes, 30, 720, 120), sameBrandCooldownHours: clamp(fb.sameBrandCooldownHours, 4, 72, 12) },
          instagramCentral: { maxFeedPer24h: clamp(igC.maxFeedPer24h, 0, igCTotal, 4), maxStoriesPer24h: clamp(igC.maxStoriesPer24h, 0, igCTotal, 8), maxReelsPer24h: clamp(igC.maxReelsPer24h, 0, igCTotal, 2), maxTotalPer24h: igCTotal, absoluteHardMaxTotal: 20, minFeedCooldownMinutes: clamp(igC.minFeedCooldownMinutes, 60, 720, 180) },
          instagramPerAccount: { maxFeedPer24h: clamp(igA.maxFeedPer24h, 0, igATotal, 2), maxStoriesPer24h: clamp(igA.maxStoriesPer24h, 0, igATotal, 4), maxReelsPer24h: clamp(igA.maxReelsPer24h, 0, igATotal, 1), maxTotalPer24h: igATotal, absoluteHardMaxTotal: 10, minFeedCooldownMinutes: clamp(igA.minFeedCooldownMinutes, 60, 720, 240) },
          x: { maxPer24h: clamp(x.maxPer24h, 0, 15, 10), absoluteHardMax: 15, minCooldownMinutes: clamp(x.minCooldownMinutes, 30, 720, 90) },
          tiktok: { maxPer24h: clamp(tt.maxPer24h, 0, 6, 3), absoluteHardMax: 6, minCooldownMinutes: clamp(tt.minCooldownMinutes, 60, 1440, 240) },
          youtube: { maxPer24h: clamp(yt.maxPer24h, 0, 5, 3), absoluteHardMax: 5, minCooldownMinutes: clamp(yt.minCooldownMinutes, 60, 1440, 360) },
          bluesky: { maxPer24h: clamp(bs.maxPer24h, 0, 20, 12), absoluteHardMax: 20, minCooldownMinutes: clamp(bs.minCooldownMinutes, 15, 720, 60) },
          telegram: { maxPer24h: clamp(tg.maxPer24h, 0, 48, 24), absoluteHardMax: 48, minCooldownMinutes: clamp(tg.minCooldownMinutes, 5, 240, 30) },
        };
      })(),
      minQualityScore: clamp(raw.minQualityScore, 70, 99, 80),
      platforms: platforms.length > 0 ? platforms : ['instagram', 'facebook', 'linkedin', 'telegram'],
      platformRules: {
        pairFacebookAndInstagram: pr.pairFacebookAndInstagram !== false,
        linkedinOnlyUnlessVisualSuitable: pr.linkedinOnlyUnlessVisualSuitable !== false,
        enforceBrandIntegrityGate: pr.enforceBrandIntegrityGate !== false,
        instagramPlacements: igPlacements.length > 0 ? igPlacements : ['post', 'story'],
        instagramStoryFormat: igStoryFormat,
      },
      contentMix: {
        mode: mixMode,
        newContentEveryNPosts: clamp(cm.newContentEveryNPosts, 2, 10, 3),
        tierOrder: 'highest_first',
        lowestTierThreshold,
        lowestTierFloor,
        allowLowestTier: cm.allowLowestTier === true,
        notifyBeforeLowestTier: cm.notifyBeforeLowestTier !== false,
        lowestTierNotifiedAt,
      },
      creativeControls: (() => {
        const cc = raw.creativeControls && typeof raw.creativeControls === 'object' ? raw.creativeControls : {};
        const validArch = [
          'cinematic_action_poster',
          'game_hud_keyart',
          'editorial_magazine_cover',
          'editorial_ivory_magazine',
          'swiss_color_flood',
          'sculptural_data_poster',
          'split_editorial_diptych',
          'monolith_hardware_frame',
          'bold_manifesto_quote',
        ];
        const archSet = new Set(validArch);
        const enabledArchetypes = [...new Set((Array.isArray(cc.enabledArchetypes) ? cc.enabledArchetypes : validArch).map((a) => String(a || '').toLowerCase()).filter((a) => archSet.has(a)))];
        const validFmt = new Set(['auto', 'editorial_carousel', 'editorial_poster', 'editorial_motion_reel']);
        const validVoices = new Set(['Aoede', 'Charon', 'Fenrir', 'Kore', 'Puck', 'Leda']);
        const validEmoji = new Set(['none', 'minimal', 'expressive']);
        const validCta = new Set(['brand_url', 'question_prompt', 'save_and_share', 'subtle']);
        const tNum = Number(cc.creativityTemperature);
        return {
          enabledArchetypes: enabledArchetypes.length > 0 ? enabledArchetypes : validArch,
          defaultPostFormat: validFmt.has(String(cc.defaultPostFormat || '')) ? String(cc.defaultPostFormat) : 'auto',
          antiRepeatWindow: clamp(cc.antiRepeatWindow, 1, 5, 3),
          alternateLightDarkPolarity: cc.alternateLightDarkPolarity !== false,
          carouselSlideCount: clamp(cc.carouselSlideCount, 3, 5, 5),
          includeReelVoiceover: cc.includeReelVoiceover !== false,
          voicePersona: validVoices.has(String(cc.voicePersona || '')) ? String(cc.voicePersona) : 'Aoede',
          aiCreativeDirector: cc.aiCreativeDirector !== false,
          autoGenerateBackgrounds: cc.autoGenerateBackgrounds !== false,
          creativityTemperature: Number.isFinite(tNum) ? Math.max(0.1, Math.min(0.9, Math.round(tNum * 20) / 20)) : 0.45,
          maxHashtags: clamp(cc.maxHashtags, 0, 10, 4),
          emojiPolicy: validEmoji.has(String(cc.emojiPolicy || '')) ? String(cc.emojiPolicy) : 'minimal',
          ctaStyle: validCta.has(String(cc.ctaStyle || '')) ? String(cc.ctaStyle) : 'brand_url',
          stripUnverifiedFreeClaims: cc.stripUnverifiedFreeClaims !== false,
          appendUtmTracking: cc.appendUtmTracking !== false,
          visualQaMinScore: clamp(cc.visualQaMinScore, 70, 98, 88),
          autoRetryOnQaFail: cc.autoRetryOnQaFail !== false,
        };
      })(),
      publishingControls: (() => {
        const pc = raw.publishingControls && typeof raw.publishingControls === 'object' ? raw.publishingControls : {};
        const validApproval = new Set(['auto_publish', 'require_approval_all', 'require_approval_new_only', 'dry_run_only']);
        const validTransport = new Set(['direct_first', 'direct_only', 'upload_post_only']);
        const validReelMode = new Set(['auto_clean_grid', 'always_share', 'reels_tab_only']);
        const validAlerts = new Set(['telegram', 'email', 'sms', 'slack', 'discord', 'in_app']);
        const alertChannels = [...new Set((Array.isArray(pc.alertChannels) ? pc.alertChannels : ['telegram', 'email', 'sms']).map((c) => String(c || '').toLowerCase()).filter((c) => validAlerts.has(c)))];
        return {
          approvalMode: validApproval.has(String(pc.approvalMode || '')) ? String(pc.approvalMode) : 'auto_publish',
          publisherTransport: validTransport.has(String(pc.publisherTransport || '')) ? String(pc.publisherTransport) : 'direct_first',
          crosspostDefaultIgAccounts: pc.crosspostDefaultIgAccounts !== false,
          reelShareToFeedMode: validReelMode.has(String(pc.reelShareToFeedMode || '')) ? String(pc.reelShareToFeedMode) : 'auto_clean_grid',
          autoRespondComments: pc.autoRespondComments !== false,
          autoRunPerformanceEval: pc.autoRunPerformanceEval !== false,
          alertChannels: alertChannels.length > 0 ? alertChannels : ['telegram', 'email', 'sms'],
        };
      })(),
      reportingConfig: normalizeReportingPayload(raw.reportingConfig),
      brandBlacklist,
      pausedUntil,
    };

    const sbUrl = (process.env.AUTOPILOT_LIBRARY_SUPABASE_URL || process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    const isPlaceholder = /dummy\.supabase\.co|your-project\.supabase\.co|example\.supabase\.co/i.test(sbUrl);
    let persisted = false;
    let storageError = null;

    if (sbUrl && sbKey && !isPlaceholder) {
      const headers = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };
      const payload = JSON.stringify(normalized, null, 2);
      try {
        let putRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/schedule-config.json`, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json', 'x-upsert': 'true' },
          body: payload,
        });
        if (putRes.status === 404 || putRes.status === 400) {
          await fetch(`${sbUrl}/storage/v1/bucket`, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: 'autopilot-secrets', name: 'autopilot-secrets', public: false }),
          }).catch(() => null);
          putRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/schedule-config.json`, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json', 'x-upsert': 'true' },
            body: payload,
          });
        }
        persisted = putRes.ok;
        if (!putRes.ok) {
          const errTxt = await putRes.text().catch(() => '');
          storageError = `Supabase Storage HTTP ${putRes.status}${errTxt ? `: ${errTxt.slice(0, 180)}` : ''}`;
        }
      } catch (err) {
        storageError = err.message;
      }
    }

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        persisted,
        storage: persisted ? 'supabase:autopilot-secrets/schedule-config.json' : 'local_only',
        ...(storageError ? { warning: storageError } : {}),
        config: normalized,
      }),
    };
  }

  if (action === 'trigger_publish_now') {
    const validSrc = new Set(['auto', 'library', 'new']);
    const source = validSrc.has(String(body.source || '').toLowerCase()) ? String(body.source).toLowerCase() : 'auto';
    const validPl = new Set(['post', 'story', 'reel']);
    const igList = (Array.isArray(body.igPlacements) ? body.igPlacements : String(body.igPlacements || 'auto').split(/[,;\s]+/))
      .map((p) => String(p || '').toLowerCase().trim())
      .filter((p) => validPl.has(p));
    const igPlacements = igList.length > 0 ? [...new Set(igList)].join(',') : 'auto';
    const minScore = String(Math.max(70, Math.min(99, Number(body.minScore) || 80)));
    const validPlatforms = new Set(['instagram', 'facebook', 'linkedin', 'telegram', 'tiktok', 'x', 'bluesky', 'youtube']);
    const platList = (Array.isArray(body.platforms) ? body.platforms : String(body.platforms || 'instagram,facebook,linkedin,telegram').split(/[,;\s]+/))
      .map((p) => String(p || '').toLowerCase().trim())
      .filter((p) => validPlatforms.has(p));
    const platforms = platList.length > 0 ? [...new Set(platList)].join(',') : 'instagram,facebook,linkedin,telegram';
    const dryRun = Boolean(body.dryRun);

    const cliCommand = `node autopilot/publisher/src/library-publisher.mjs --source ${source}${igPlacements !== 'auto' ? ` --ig-placements ${igPlacements}` : ''} --min-score ${minScore} --platforms ${platforms}${dryRun ? ' --dry-run' : ' --approved --ignore-schedule'}`;
    const ghToken = (process.env.GITHUB_DISPATCH_TOKEN || process.env.GITHUB_TOKEN || '').trim();

    if (!ghToken) {
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify({
          ok: true,
          triggered: false,
          cliCommand,
          hint: 'Add GITHUB_DISPATCH_TOKEN (fine-grained PAT with Actions: Read & Write) in Netlify env vars to dispatch GitHub Actions directly from the app.',
        }),
      };
    }

    try {
      const ghRes = await fetch(
        'https://api.github.com/repos/sentAIent/sentaient_conversion_hub_7382/actions/workflows/autopilot-library-eval.yml/dispatches',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${ghToken}`,
            Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json',
            'User-Agent': 'SentAIent-Autopilot-App/1.0',
          },
          body: JSON.stringify({
            ref: 'main',
            inputs: {
              mode: 'publish_and_eval',
              min_score: minScore,
              platforms,
              source,
              ig_placements: igPlacements,
              dry_run: dryRun,
            },
          }),
        }
      );
      if (ghRes.ok || ghRes.status === 204) {
        return {
          statusCode: 200,
          headers: secHeaders,
          body: JSON.stringify({
            ok: true,
            triggered: true,
            workflowUrl: 'https://github.com/sentAIent/sentaient_conversion_hub_7382/actions/workflows/autopilot-library-eval.yml',
            source,
            igPlacements,
            dryRun,
          }),
        };
      }
      const errTxt = await ghRes.text().catch(() => '');
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify({
          ok: true,
          triggered: false,
          cliCommand,
          hint: `GitHub dispatch returned HTTP ${ghRes.status}${errTxt ? `: ${errTxt.slice(0, 140)}` : ''}.`,
        }),
      };
    } catch (err) {
      return {
        statusCode: 200,
        headers: secHeaders,
        body: JSON.stringify({
          ok: true,
          triggered: false,
          cliCommand,
          hint: `GitHub dispatch error: ${err.message}`,
        }),
      };
    }
  }

  if (action === 'get_brand_profile_kits') {
    const sbUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.AUTOPILOT_LIBRARY_SUPABASE_URL || process.env.VITE_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    let kits = {};
    if (sbUrl && sbKey && !/dummy\.supabase\.co/i.test(sbUrl)) {
      try {
        const res = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/brand-profile-kits.json`, {
          headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
        });
        if (res.ok) {
          const parsedKits = await res.json().catch(() => null);
          if (parsedKits && typeof parsedKits === 'object') kits = parsedKits.kits || parsedKits;
        }
      } catch {
        // Optional remote storage
      }
    }
    const apiReadiness = {
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
      bluesky: Boolean(process.env.BLUESKY_HANDLE && process.env.BLUESKY_APP_PASSWORD),
      facebook: Boolean(process.env.FACEBOOK_PAGE_ID && process.env.META_PAGE_ACCESS_TOKEN),
      youtube: Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET && process.env.YOUTUBE_REFRESH_TOKEN),
      instagram: false,
      linkedin: false,
      x: false,
      tiktok: false,
    };
    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({ ok: true, kits, apiReadiness }),
    };
  }

  if (action === 'save_brand_profile_kit') {
    const brandId = String(body.brandId || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const kit = body.kit && typeof body.kit === 'object' ? body.kit : null;
    if (!brandId || !kit) {
      return { statusCode: 400, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'brandId and kit are required.' }) };
    }
    const maxLengths = { telegram: 255, bluesky: 256, facebook: 101, youtube: 1000, instagram: 150, linkedin: 220, x: 160, tiktok: 80 };
    const cleanBios = {};
    for (const [plat, max] of Object.entries(maxLengths)) {
      if (kit.bios && typeof kit.bios[plat] === 'string') {
        cleanBios[plat] = kit.bios[plat].slice(0, max);
      }
    }
    const normalizedKit = {
      brandId,
      displayName: sanitizePromptInput(String(kit.displayName || brandId), 80),
      category: sanitizePromptInput(String(kit.category || ''), 80),
      webUrl: /^https?:\/\//i.test(String(kit.webUrl || '')) ? String(kit.webUrl).trim().slice(0, 240) : 'https://sentaient.com',
      logoPath: sanitizePromptInput(String(kit.logoPath || '/sentaient_logo_final.png'), 240),
      bios: cleanBios,
      updatedAt: new Date().toISOString(),
    };

    const sbUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.AUTOPILOT_LIBRARY_SUPABASE_URL || process.env.VITE_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    let persisted = false;
    if (sbUrl && sbKey && !/dummy\.supabase\.co/i.test(sbUrl)) {
      const headers = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };
      let allKits = {};
      try {
        const gRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/brand-profile-kits.json`, { headers });
        if (gRes.ok) {
          const gJson = await gRes.json().catch(() => null);
          if (gJson && typeof gJson === 'object') allKits = gJson.kits || gJson;
        }
      } catch {}
      allKits[brandId] = normalizedKit;
      const putRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/brand-profile-kits.json`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', 'x-upsert': 'true' },
        body: JSON.stringify({ updatedAt: new Date().toISOString(), kits: allKits }, null, 2),
      }).catch(() => null);
      persisted = Boolean(putRes && putRes.ok);
    }
    return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, persisted, kit: normalizedKit }) };
  }

  if (action === 'sync_social_profile') {
    const kit = body.kit && typeof body.kit === 'object' ? body.kit : {};
    const requested = Array.isArray(body.platforms) ? body.platforms : ['telegram', 'facebook', 'bluesky', 'youtube'];
    const logoPublicUrl = kit.logoPath
      ? (String(kit.logoPath).startsWith('http') ? kit.logoPath : `https://sentaient.com/${String(kit.logoPath).replace(/^\/+/, '')}`)
      : 'https://sentaient.com/sentaient_logo_final.png';
    const results = [];

    for (const rawPlat of requested) {
      const plat = String(rawPlat || '').toLowerCase();
      if (plat === 'telegram') {
        if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
          results.push({ ok: false, platform: 'telegram', status: 'not_configured', updatedFields: [], detail: 'TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID missing.' });
          continue;
        }
        const base = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;
        const updatedFields = [];
        const errors = [];
        if (kit.bios?.telegram) {
          const r = await fetch(`${base}/setChatDescription`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, description: String(kit.bios.telegram).slice(0, 255) }),
          });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.ok !== false) updatedFields.push('bio'); else errors.push(j.description || `HTTP ${r.status}`);
        }
        if (kit.displayName) {
          const r = await fetch(`${base}/setChatTitle`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, title: String(kit.displayName).slice(0, 128) }),
          });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.ok !== false) updatedFields.push('title'); else errors.push(j.description || `HTTP ${r.status}`);
        }
        results.push({
          ok: updatedFields.length > 0 && errors.length === 0,
          platform: 'telegram',
          status: updatedFields.length > 0 ? (errors.length === 0 ? 'synced' : 'partial') : 'error',
          updatedFields,
          detail: errors.length ? errors.join('; ') : `Updated ${updatedFields.join(', ')}.`,
        });
      } else if (plat === 'facebook') {
        if (!process.env.FACEBOOK_PAGE_ID || !process.env.META_PAGE_ACCESS_TOKEN) {
          results.push({ ok: false, platform: 'facebook', status: 'not_configured', updatedFields: [], detail: 'FACEBOOK_PAGE_ID or META_PAGE_ACCESS_TOKEN missing.' });
          continue;
        }
        const params = new URLSearchParams({ picture: logoPublicUrl, access_token: process.env.META_PAGE_ACCESS_TOKEN });
        const r = await fetch(`https://graph.facebook.com/v22.0/${encodeURIComponent(process.env.FACEBOOK_PAGE_ID)}/picture?${params.toString()}`, { method: 'POST' });
        const j = await r.json().catch(() => ({}));
        results.push({
          ok: r.ok && !j.error,
          platform: 'facebook',
          status: r.ok && !j.error ? 'synced' : 'error',
          updatedFields: r.ok && !j.error ? ['avatar'] : [],
          detail: r.ok && !j.error ? 'Updated Facebook Page picture via Graph API.' : (j?.error?.message || `HTTP ${r.status}`),
        });
      } else if (plat === 'bluesky') {
        if (!process.env.BLUESKY_HANDLE || !process.env.BLUESKY_APP_PASSWORD) {
          results.push({ ok: false, platform: 'bluesky', status: 'not_configured', updatedFields: [], detail: 'BLUESKY_HANDLE or BLUESKY_APP_PASSWORD missing.' });
          continue;
        }
        const sRes = await fetch('https://bsky.social/xrpc/com.atproto.server.createSession', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: process.env.BLUESKY_HANDLE, password: process.env.BLUESKY_APP_PASSWORD }),
        });
        const sess = await sRes.json().catch(() => ({}));
        if (!sRes.ok || !sess.accessJwt) {
          results.push({ ok: false, platform: 'bluesky', status: 'error', updatedFields: [], detail: sess.message || `HTTP ${sRes.status}` });
          continue;
        }
        const gRes = await fetch(`https://bsky.social/xrpc/com.atproto.repo.getRecord?repo=${encodeURIComponent(sess.did)}&collection=app.bsky.actor.profile&rkey=self`, {
          headers: { Authorization: `Bearer ${sess.accessJwt}` },
        });
        const existing = gRes.ok ? ((await gRes.json().catch(() => ({})))?.value || {}) : {};
        const nextRec = {
          $type: 'app.bsky.actor.profile',
          ...existing,
          ...(kit.displayName ? { displayName: String(kit.displayName).slice(0, 64) } : {}),
          ...(kit.bios?.bluesky ? { description: String(kit.bios.bluesky).slice(0, 256) } : {}),
        };
        const pRes = await fetch('https://bsky.social/xrpc/com.atproto.repo.putRecord', {
          method: 'POST',
          headers: { Authorization: `Bearer ${sess.accessJwt}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ repo: sess.did, collection: 'app.bsky.actor.profile', rkey: 'self', record: nextRec }),
        });
        const pJson = await pRes.json().catch(() => ({}));
        results.push({
          ok: pRes.ok && !pJson.error,
          platform: 'bluesky',
          status: pRes.ok && !pJson.error ? 'synced' : 'error',
          updatedFields: pRes.ok && !pJson.error ? ['title', 'bio'] : [],
          detail: pRes.ok && !pJson.error ? `Updated profile on @${process.env.BLUESKY_HANDLE}.` : (pJson.message || `HTTP ${pRes.status}`),
        });
      } else if (plat === 'youtube') {
        if (!process.env.YOUTUBE_CLIENT_ID || !process.env.YOUTUBE_CLIENT_SECRET || !process.env.YOUTUBE_REFRESH_TOKEN) {
          results.push({ ok: false, platform: 'youtube', status: 'not_configured', updatedFields: [], detail: 'YouTube OAuth credentials missing.' });
          continue;
        }
        const tRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: process.env.YOUTUBE_CLIENT_ID,
            client_secret: process.env.YOUTUBE_CLIENT_SECRET,
            refresh_token: process.env.YOUTUBE_REFRESH_TOKEN,
            grant_type: 'refresh_token',
          }),
        });
        const tok = await tRes.json().catch(() => ({}));
        if (!tRes.ok || !tok.access_token) {
          results.push({ ok: false, platform: 'youtube', status: 'error', updatedFields: [], detail: tok.error_description || `Token HTTP ${tRes.status}` });
          continue;
        }
        const cRes = await fetch('https://www.googleapis.com/youtube/v3/channels?part=id,brandingSettings&mine=true', {
          headers: { Authorization: `Bearer ${tok.access_token}` },
        });
        const ch = (await cRes.json().catch(() => ({})))?.items?.[0];
        if (!ch?.id) {
          results.push({ ok: false, platform: 'youtube', status: 'error', updatedFields: [], detail: 'Unable to resolve YouTube channel ID.' });
          continue;
        }
        const uRes = await fetch('https://www.googleapis.com/youtube/v3/channels?part=brandingSettings', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${tok.access_token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: ch.id, brandingSettings: { channel: { ...(ch.brandingSettings?.channel || {}), description: String(kit.bios?.youtube || '').slice(0, 1000) } } }),
        });
        const uJson = await uRes.json().catch(() => ({}));
        results.push({
          ok: uRes.ok && !uJson.error,
          platform: 'youtube',
          status: uRes.ok && !uJson.error ? 'synced' : 'error',
          updatedFields: uRes.ok && !uJson.error ? ['bio'] : [],
          detail: uRes.ok && !uJson.error ? 'Updated YouTube channel description.' : (uJson?.error?.message || `HTTP ${uRes.status}`),
        });
      } else {
        results.push({
          ok: false,
          platform: plat,
          status: 'manual_copy_kit',
          updatedFields: [],
          detail: `${plat} official API is read-only for bio/avatar — use the 1-click Copy Kit.`,
        });
      }
    }
    return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, results }) };
  }

  if (action === 'list_content_library') {
    if (!cfg.enabled) {
      return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, items: [], summary: { total: 0, posted: 0, queuedS: 0, queuedA: 0, holdLowest: 0, archived: 0, byBrand: {} } }) };
    }
    const statusFilter = String(body.status || 'all').toLowerCase();
    const tierFilter = String(body.tier || 'all').toLowerCase();
    const brandFilter = String(body.brand || 'all').toLowerCase().replace(/[^a-z0-9]/g, '');
    const search = String(body.search || '').trim().toLowerCase();
    const sortBy = String(body.sortBy || 'score_desc').toLowerCase();

    let rows = [];
    for (let from = 0; from < 2000; from += 1000) {
      const r = await sbFetch(
        cfg,
        `autopilot_content?select=id,timestamp,type,title,brand_name,app_name,platform,status,overall_score,score_grade,category,views,impressions,engagement_rate,shares,variance_percent,calibration_status,learning_takeaway,website_url,details,created_at&order=overall_score.desc,id.asc&limit=1000&offset=${from}`
      );
      if (!Array.isArray(r.data) || r.data.length === 0) break;
      rows.push(...r.data);
      if (r.data.length < 1000) break;
    }

    // Load ledger from Supabase Storage to merge any posted items not yet written back
    const sbUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    const ledgerById = new Map();
    const ledgerByKey = new Map();
    const normBrand = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const normTitle = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (sbUrl && sbKey && !/dummy\.supabase\.co/i.test(sbUrl)) {
      try {
        const lRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/library-publish-ledger.json`, {
          headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
        });
        if (lRes.ok) {
          const lJson = await lRes.json().catch(() => ({}));
          for (const e of lJson.entries || []) {
            if (!e || e.dryRun || (e.status !== 'published' && e.status !== 'partial')) continue;
            if (e.libraryId) ledgerById.set(e.libraryId, e);
            if (e.brandName && e.title) ledgerByKey.set(`${normBrand(e.brandName)}::${normTitle(e.title)}`, e);
          }
        }
      } catch {}
    }

    const summary = { total: 0, posted: 0, queuedS: 0, queuedA: 0, holdLowest: 0, archived: 0, byBrand: {} };
    const enriched = rows.map((row) => {
      const bName = row.brand_name || row.app_name || 'SentAIent';
      const bKey = normBrand(bName);
      const tKey = `${bKey}::${normTitle(row.title)}`;
      const ledgerHit = ledgerById.get(row.id) || ledgerByKey.get(tKey) || null;
      const details = row.details && typeof row.details === 'object' ? row.details : {};
      const rawStatus = String(row.status || '').toLowerCase();
      const score = Number(row.overall_score || 0);
      const isPosted =
        rawStatus === 'published' ||
        rawStatus === 'partial' ||
        details.publishCategory === 'posted' ||
        Boolean(details.postedRunId) ||
        Boolean(ledgerHit);
      const isArchived = rawStatus === 'archived';
      const publishStatus = isArchived
        ? 'archived'
        : isPosted
        ? 'posted'
        : score >= 80
        ? 'queued'
        : score >= 70
        ? 'hold_lowest_tier'
        : 'low_priority';
      const ratingTier = score >= 90 ? '90-100' : score >= 80 ? '80-89' : score >= 70 ? '70-79' : '<70';

      summary.total += 1;
      if (!summary.byBrand[bKey]) summary.byBrand[bKey] = { brandId: bKey, brandName: bName, total: 0, posted: 0, queued: 0 };
      summary.byBrand[bKey].total += 1;
      if (isPosted) {
        summary.posted += 1;
        summary.byBrand[bKey].posted += 1;
      } else if (isArchived) {
        summary.archived += 1;
      } else if (score >= 90) {
        summary.queuedS += 1;
        summary.byBrand[bKey].queued += 1;
      } else if (score >= 80) {
        summary.queuedA += 1;
        summary.byBrand[bKey].queued += 1;
      } else if (score >= 70) {
        summary.holdLowest += 1;
      }

      return {
        id: row.id,
        title: row.title,
        brandId: bKey,
        brandName: bName,
        type: row.type || 'social',
        category: row.category || '',
        platform: row.platform || '',
        score,
        grade: row.score_grade || (score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 70 ? 'B' : 'C'),
        ratingTier,
        publishStatus,
        rawStatus: row.status,
        publishedAt: details.publishedAt || ledgerHit?.publishedAt || null,
        postedPlatforms: details.postedPlatforms || ledgerHit?.platforms || [],
        liveUrls: details.liveUrls || ledgerHit?.liveUrls || [],
        visualArchetype: details.visualArchetype || ledgerHit?.visualArchetype || null,
        tags: Array.isArray(details.tags) ? details.tags : [],
        views: Number(row.views || ledgerHit?.actualMetrics?.views || 0),
        impressions: Number(row.impressions || ledgerHit?.actualMetrics?.impressions || 0),
        engagementRate: Number(row.engagement_rate || ledgerHit?.actualMetrics?.engagementRate || 0),
        shares: Number(row.shares || ledgerHit?.actualMetrics?.shares || 0),
        variancePercent: row.variance_percent ?? null,
        timestamp: row.timestamp || row.created_at || null,
      };
    });

    const filtered = enriched.filter((it) => {
      if (statusFilter === 'posted' && it.publishStatus !== 'posted') return false;
      if (statusFilter === 'queued' && it.publishStatus !== 'queued' && it.publishStatus !== 'hold_lowest_tier') return false;
      if (statusFilter === 'archived' && it.publishStatus !== 'archived') return false;
      if (tierFilter !== 'all' && it.ratingTier !== tierFilter) return false;
      if (brandFilter && brandFilter !== 'all' && it.brandId !== brandFilter) return false;
      if (search && !`${it.title} ${it.brandName} ${it.category} ${(it.tags || []).join(' ')}`.toLowerCase().includes(search)) return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === 'recent_posted') return String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''));
      if (sortBy === 'views_desc') return b.views - a.views || b.score - a.score;
      if (sortBy === 'newest') return String(b.timestamp || '').localeCompare(String(a.timestamp || ''));
      return b.score - a.score;
    });

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        totalFiltered: filtered.length,
        items: filtered.slice(0, 200),
        summary,
      }),
    };
  }

  if (action === 'update_content_item_meta') {
    const id = String(body.id || '').trim();
    if (!id) return { statusCode: 400, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'id is required.' }) };
    const existingRes = await sbFetch(cfg, `autopilot_content?id=eq.${encodeURIComponent(id)}&select=id,status,category,details&limit=1`);
    const existing = Array.isArray(existingRes.data) ? existingRes.data[0] : null;
    if (!existing) return { statusCode: 404, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Content item not found.' }) };

    const validStatuses = new Set(['ready_to_publish', 'published', 'partial', 'archived']);
    const nextStatus = body.status && validStatuses.has(String(body.status)) ? String(body.status) : existing.status;
    const nextCategory = typeof body.category === 'string' ? sanitizePromptInput(body.category, 60) : existing.category;
    const nextDetails = { ...(existing.details && typeof existing.details === 'object' ? existing.details : {}) };
    if (Array.isArray(body.tags)) {
      nextDetails.tags = body.tags.map((t) => sanitizePromptInput(String(t || ''), 32)).filter(Boolean).slice(0, 10);
    }
    if (nextStatus === 'published') {
      nextDetails.publishCategory = 'posted';
      if (!nextDetails.publishedAt) nextDetails.publishedAt = new Date().toISOString();
    } else if (nextStatus === 'ready_to_publish') {
      nextDetails.publishCategory = 'queued';
      delete nextDetails.postedRunId;
    } else if (nextStatus === 'archived') {
      nextDetails.publishCategory = 'archived';
    }

    const patchRes = await sbFetch(cfg, `autopilot_content?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ status: nextStatus, category: nextCategory, details: nextDetails }),
    });
    return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: patchRes.ok, id, status: nextStatus, category: nextCategory, tags: nextDetails.tags || [] }) };
  }

  if (action === 'run_analytics_sync') {
    const sbUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    const token = (process.env.META_PAGE_ACCESS_TOKEN || '').trim();
    if (!sbUrl || !sbKey) {
      return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Supabase service credentials not configured.' }) };
    }
    const headers = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };
    const lRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/library-publish-ledger.json`, { headers }).catch(() => null);
    const ledger = lRes && lRes.ok ? await lRes.json().catch(() => ({ entries: [] })) : { entries: [] };
    const entries = Array.isArray(ledger.entries) ? ledger.entries : [];
    let syncedCount = 0;

    if (token) {
      const fbTokenCache = new Map();
      const resolveFbToken = async (pageId) => {
        const pid = String(pageId || process.env.FACEBOOK_PAGE_ID || '215095011697482').trim();
        if (fbTokenCache.has(pid)) return fbTokenCache.get(pid);
        try {
          const tRes = await fetch(`https://graph.facebook.com/v22.0/${encodeURIComponent(pid)}?fields=access_token&access_token=${encodeURIComponent(token)}`);
          if (tRes.ok) {
            const tData = await tRes.json().catch(() => ({}));
            if (tData?.access_token) {
              fbTokenCache.set(pid, String(tData.access_token).trim());
              return fbTokenCache.get(pid);
            }
          }
        } catch {
          // Fallback to user token
        }
        fbTokenCache.set(pid, token);
        return token;
      };

      for (const e of entries.slice(-20)) {
        const metaLinks = (e.liveUrls || []).filter((l) => l?.postId && (l.platform === 'instagram' || l.platform === 'facebook') && !/^ci\d+_|^demo_|^dry_/i.test(String(l.postId)));
        let views = 0; let impressions = 0; let reach = 0; let likes = 0; let comments = 0; let shares = 0; let saves = 0; let clicks = 0; let hits = 0;
        for (const l of metaLinks) {
          if (l.platform === 'instagram') {
            const f = await fetch(`https://graph.facebook.com/v22.0/${encodeURIComponent(l.postId)}?fields=like_count,comments_count&access_token=${encodeURIComponent(token)}`).catch(() => null);
            if (f && f.ok) { const d = await f.json().catch(() => ({})); likes += Number(d.like_count || 0); comments += Number(d.comments_count || 0); hits += 1; }
            const ins = await fetch(`https://graph.facebook.com/v22.0/${encodeURIComponent(l.postId)}/insights?metric=views,reach,saved,shares&access_token=${encodeURIComponent(token)}`).catch(() => null);
            if (ins && ins.ok) {
              const idata = await ins.json().catch(() => ({}));
              for (const m of idata.data || []) {
                const v = Number(m?.values?.[0]?.value ?? m?.total_value?.value ?? 0);
                if (m.name === 'views') { views += v; impressions += v; }
                else if (m.name === 'reach') reach += v;
                else if (m.name === 'saved') saves += v;
                else if (m.name === 'shares') shares += v;
              }
              hits += 1;
            }
          } else if (l.platform === 'facebook') {
            const fbPid = String(l.postId).trim();
            const fbPageId = l.pageId || (fbPid.includes('_') ? fbPid.split('_')[0] : '') || process.env.FACEBOOK_PAGE_ID || '215095011697482';
            const fbToken = await resolveFbToken(fbPageId);
            const f = await fetch(`https://graph.facebook.com/v22.0/${encodeURIComponent(fbPid)}?fields=likes.summary(true),comments.summary(true),shares&access_token=${encodeURIComponent(fbToken)}`).catch(() => null);
            if (f && f.ok) {
              const d = await f.json().catch(() => ({}));
              likes += Number(d?.likes?.summary?.total_count || 0);
              comments += Number(d?.comments?.summary?.total_count || 0);
              shares += Number(d?.shares?.count || 0);
              hits += 1;
            }
            const ins = await fetch(`https://graph.facebook.com/v22.0/${encodeURIComponent(fbPid)}/insights?metric=post_media_view,post_clicks,post_reactions_by_type_total&access_token=${encodeURIComponent(fbToken)}`).catch(() => null);
            if (ins && ins.ok) {
              const idata = await ins.json().catch(() => ({}));
              for (const m of idata.data || []) {
                const rawV = m?.values?.[0]?.value ?? m?.total_value?.value;
                if (m.name === 'post_reactions_by_type_total') {
                  if (rawV && typeof rawV === 'object' && likes === 0) {
                    likes += Object.values(rawV).reduce((s, n) => s + (Number.isFinite(Number(n)) ? Number(n) : 0), 0);
                  }
                  continue;
                }
                const v = Number(rawV ?? 0);
                if (m.name === 'post_media_view' || m.name === 'post_impressions') { views += v; impressions += v; }
                else if (m.name === 'post_impressions_unique') reach += v;
                else if (m.name === 'post_clicks') clicks += v;
              }
              hits += 1;
            }
          }
        }
        if (hits > 0) {
          const engagements = likes + comments + shares + saves;
          const denom = Math.max(reach, impressions, views);
          e.actualMetrics = {
            views, impressions, reach, likes, comments, shares, saves, clicks, engagements,
            engagementRate: denom > 0 ? Math.round((engagements / denom) * 10000) / 100 : 0,
            syncedAt: new Date().toISOString(),
          };
          e.evaluatedAt = e.actualMetrics.syncedAt;
          syncedCount += 1;
          const targetId = e.libraryId && !String(e.libraryId).startsWith('fresh_') ? e.libraryId : e.runId;
          if (targetId) {
            await sbFetch(cfg, `autopilot_content?id=eq.${encodeURIComponent(targetId)}`, {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({ views, impressions, shares, engagement_rate: e.actualMetrics.engagementRate, actual_views: views }),
            });
          }
        }
      }
      await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/library-publish-ledger.json`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', 'x-upsert': 'true' },
        body: JSON.stringify(ledger, null, 2),
      }).catch(() => null);
    }

    return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, syncedCount, metaConfigured: Boolean(token), entriesCount: entries.length }) };
  }

  if (action === 'get_reporting_config') {
    const defaultCfg = normalizeReportingPayload({ emails: preAuth.isAdmin ? ['bleonard@sentaient.com'] : [] });
    const sbUrl = (process.env.AUTOPILOT_LIBRARY_SUPABASE_URL || process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    if (sbUrl && sbKey) {
      const headers = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };
      if (preAuth.isAdmin) {
        const sRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/schedule-config.json`, { headers }).catch(() => null);
        if (sRes && sRes.ok) {
          const remote = await sRes.json().catch(() => null);
          if (remote?.reportingConfig) {
            return {
              statusCode: 200,
              headers: secHeaders,
              body: JSON.stringify({
                ok: true,
                scope: 'admin',
                channelsReady,
                reportingConfig: normalizeReportingPayload(remote.reportingConfig),
              }),
            };
          }
        }
      } else if (preAuth.authenticated && preAuth.uid) {
        const tenantPath = `autopilot-secrets/tenants/${sanitizeTenantUid(preAuth.uid)}.json`;
        const wRes = await fetch(`${sbUrl}/storage/v1/object/${tenantPath}`, { headers }).catch(() => null);
        if (wRes && wRes.ok) {
          const ws = await wRes.json().catch(() => null);
          if (ws?.reportingConfig) {
            return {
              statusCode: 200,
              headers: secHeaders,
              body: JSON.stringify({
                ok: true,
                scope: 'tenant',
                channelsReady,
                reportingConfig: normalizeReportingPayload(ws.reportingConfig),
              }),
            };
          }
        }
      }
    }
    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        scope: preAuth.isAdmin ? 'admin' : preAuth.authenticated ? 'tenant' : 'local',
        channelsReady,
        reportingConfig: defaultCfg,
      }),
    };
  }

  if (action === 'save_reporting_config') {
    if (!preAuth.authenticated || !preAuth.uid) {
      return { statusCode: 401, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Sign in required to save report delivery settings.' }) };
    }
    const reportingConfig = normalizeReportingPayload(body.reportingConfig || body);
    const sbUrl = (process.env.AUTOPILOT_LIBRARY_SUPABASE_URL || process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    if (!sbUrl || !sbKey) {
      return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, persisted: false, reportingConfig }) };
    }
    const headers = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };
    if (preAuth.isAdmin) {
      const prevRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/schedule-config.json`, { headers }).catch(() => null);
      const prev = prevRes && prevRes.ok ? await prevRes.json().catch(() => ({})) : {};
      const next = { ...prev, reportingConfig, updatedAt: new Date().toISOString() };
      const upRes = await fetch(`${sbUrl}/storage/v1/object/autopilot-secrets/schedule-config.json`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json', 'x-upsert': 'true' },
        body: JSON.stringify(next, null, 2),
      }).catch(() => null);
      return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, scope: 'admin', persisted: Boolean(upRes && upRes.ok), reportingConfig }) };
    }
    const tenantPath = `autopilot-secrets/tenants/${sanitizeTenantUid(preAuth.uid)}.json`;
    const prevRes = await fetch(`${sbUrl}/storage/v1/object/${tenantPath}`, { headers }).catch(() => null);
    const prev = prevRes && prevRes.ok ? await prevRes.json().catch(() => ({})) : {};
    const next = { ...prev, reportingConfig, updatedAt: new Date().toISOString() };
    const upRes = await fetch(`${sbUrl}/storage/v1/object/${tenantPath}`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json', 'x-upsert': 'true' },
      body: JSON.stringify(next, null, 2),
    }).catch(() => null);
    return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, scope: 'tenant', persisted: Boolean(upRes && upRes.ok), reportingConfig }) };
  }

  if (action === 'send_daily_report_now') {
    if (!preAuth.authenticated || !preAuth.uid) {
      return { statusCode: 401, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Sign in required to send reports.' }) };
    }
    const reportingConfig = normalizeReportingPayload(body.reportingConfig || body);
    const [liveEval, liveHealth] = await Promise.all([fetchLiveEvalReport(cfg), fetchLiveHealthStatus(cfg)]);
    const totals = liveEval?.totals || {};
    const views = Number(totals.actualViews || totals.views || 0);
    const eng = Number(totals.actualEngagements || totals.engagements || 0);
    const engRate = views > 0 ? Math.round((eng / views) * 10000) / 100 : 0;
    const deep = liveEval?.deepAnalytics || {};
    const summaryText = [
      `📊 SentAIent Autopilot Daily Deep Analytics Report`,
      `Views: ${views.toLocaleString()} | Reach: ${Number(totals.reach || 0).toLocaleString()} | Eng: ${eng} (${engRate}%)`,
      `Tracked Posts: ${Number(liveEval?.totalPublishedTracked || 0)} | Alternatives Logged: ${Number(deep?.alternativesAnalysis?.summary?.totalAlternativesLogged || 0)}`,
      ...(deep?.strategicInsights || []).slice(0, 3).map((s) => `• ${s}`),
      `Full Lab: https://sentaient.com/autopilot/planner?tab=results`,
    ].join('\n');
    const summaryHtml = `<div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;padding:24px;background:#0f172a;color:#e2e8f0;border-radius:14px;">
      <h2 style="color:#22d3ee;margin-top:0;">SentAIent Autopilot — Daily Deep Analytics</h2>
      <p style="line-height:1.6;">${summaryText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</p>
      <p style="margin-top:18px;"><a href="https://sentaient.com/autopilot/planner?tab=results" style="display:inline-block;padding:10px 18px;background:#22d3ee;color:#0f172a;font-weight:700;border-radius:8px;text-decoration:none;">Open Deep Analytics Lab →</a></p>
    </div>`;

    const delivery = {};
    if (reportingConfig.channels.telegram) {
      const tgIds = reportingConfig.telegramChatIds.length > 0
        ? reportingConfig.telegramChatIds
        : preAuth.isAdmin && process.env.TELEGRAM_CHAT_ID
        ? [process.env.TELEGRAM_CHAT_ID]
        : [];
      if (!process.env.TELEGRAM_BOT_TOKEN || tgIds.length === 0) {
        delivery.telegram = { status: 'not_configured', detail: 'Add your Telegram Chat ID (and bot token in server env).' };
      } else {
        let sentCount = 0;
        for (const cid of tgIds) {
          const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: cid, text: summaryText, disable_web_page_preview: true }),
          }).catch(() => null);
          if (r && r.ok) sentCount += 1;
        }
        delivery.telegram = { status: sentCount > 0 ? 'sent' : 'error', sentCount, targetCount: tgIds.length };
      }
    }
    if (reportingConfig.channels.email) {
      if (reportingConfig.emails.length === 0) {
        delivery.email = { status: 'not_configured', detail: 'Add at least one email address.' };
      } else if (process.env.RESEND_API_KEY) {
        const r = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: 'SentAIent Autopilot <autopilot@sentaient.com>',
            to: reportingConfig.emails,
            subject: `SentAIent Autopilot Daily Analytics — ${views.toLocaleString()} views, ${eng} eng`,
            html: summaryHtml,
          }),
        }).catch(() => null);
        delivery.email = { status: r && r.ok ? 'sent' : 'error', targetCount: reportingConfig.emails.length };
      } else if (process.env.SENDGRID_API_KEY) {
        const r = await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: { Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            personalizations: [{ to: reportingConfig.emails.map((email) => ({ email })) }],
            from: { email: 'autopilot@sentaient.com', name: 'SentAIent Autopilot' },
            subject: `SentAIent Autopilot Daily Analytics — ${views.toLocaleString()} views, ${eng} eng`,
            content: [{ type: 'text/html', value: summaryHtml }],
          }),
        }).catch(() => null);
        delivery.email = { status: r && r.ok ? 'sent' : 'error', targetCount: reportingConfig.emails.length };
      } else {
        delivery.email = { status: 'not_configured', detail: 'Server needs RESEND_API_KEY or SENDGRID_API_KEY.' };
      }
    }
    if (reportingConfig.channels.sms) {
      const hasTwilio = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER);
      if (!hasTwilio || reportingConfig.smsNumbers.length === 0) {
        delivery.sms = { status: 'not_configured', detail: hasTwilio ? 'Add at least one E.164 phone number.' : 'Server needs Twilio credentials.' };
      } else {
        const auth = Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
        let sentCount = 0;
        for (const to of reportingConfig.smsNumbers) {
          const form = new URLSearchParams({ From: process.env.TWILIO_FROM_NUMBER, To: to, Body: summaryText.slice(0, 300) });
          const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(process.env.TWILIO_ACCOUNT_SID)}/Messages.json`, {
            method: 'POST',
            headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
            body: form.toString(),
          }).catch(() => null);
          if (r && r.ok) sentCount += 1;
        }
        delivery.sms = { status: sentCount > 0 ? 'sent' : 'error', sentCount, targetCount: reportingConfig.smsNumbers.length };
      }
    }
    if (reportingConfig.channels.slack && reportingConfig.slackWebhookUrl) {
      const r = await fetch(reportingConfig.slackWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: summaryText }),
      }).catch(() => null);
      delivery.slack = { status: r && r.ok ? 'sent' : 'error' };
    }
    if (reportingConfig.channels.discord && reportingConfig.discordWebhookUrl) {
      const r = await fetch(reportingConfig.discordWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: summaryText.slice(0, 1900) }),
      }).catch(() => null);
      delivery.discord = { status: r && r.ok ? 'sent' : 'error' };
    }

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        delivery,
        healthOpenIncidents: Object.values(liveHealth?.incidents || {}).filter((i) => i?.status === 'open').length,
      }),
    };
  }

  if (action === 'import_brand_dna_from_url') {
    const urlCheck = validatePublicHttpsUrl(body.url);
    if (!urlCheck.ok) {
      return { statusCode: 400, headers: secHeaders, body: JSON.stringify({ ok: false, error: urlCheck.error }) };
    }
    const brief = sanitizePromptInput(String(body.brandBrief || ''), 500);
    let html = '';
    let fetchError = null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort('brand_import_timeout'), 6000);
    try {
      const pageRes = await fetch(urlCheck.url, {
        method: 'GET',
        redirect: 'follow',
        signal: ctrl.signal,
        headers: { 'User-Agent': 'SentAIentAutoPilotBot/1.0 (+https://sentaient.com/autopilot)' },
      });
      if (pageRes.ok) {
        const reader = pageRes.body?.getReader?.();
        if (reader) {
          let total = 0;
          const chunks = [];
          while (total < 250000) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            total += value.byteLength;
          }
          html = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf-8');
          await reader.cancel().catch(() => {});
        } else {
          html = (await pageRes.text()).slice(0, 250000);
        }
      } else {
        fetchError = `HTTP ${pageRes.status}`;
      }
    } catch (err) {
      fetchError = err?.message || 'Unable to fetch site HTML';
    } finally {
      clearTimeout(timer);
    }

    const signals = extractBrandSignalsFromHtml(html, urlCheck.url);
    let rawSlug = signals.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || 'client-brand';
    if (isInternalBrandId(rawSlug)) {
      rawSlug = `${rawSlug}-client`;
    }
    const defaultKeyword = (signals.name.split(/\s+/)[0] || 'START').replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 10) || 'START';
    let synthesized = {
      id: rawSlug,
      name: signals.name,
      websiteUrl: urlCheck.url,
      category: 'SaaS & Digital Product',
      tagline: signals.description || signals.h1 || `Modern software built for faster outcomes at ${signals.hostname}.`,
      accentHex: signals.themeColor || '#22D3EE',
      logoUrl: signals.logoUrl || '',
      audience: 'Founders, operators, and growth-focused teams',
      voiceRules: 'Clear, direct, concrete benefits. Zero hype or empty buzzwords.',
      commentKeyword: defaultKeyword,
      featureBenefits: signals.h2s.length >= 2
        ? signals.h2s.slice(0, 3)
        : [
            `Launch faster with ${signals.name}`,
            'Clear workflows with zero manual friction',
            'Built for measurable everyday results',
          ],
      plainEnglishHooks: [
        signals.h1 && signals.h1.length <= 54 ? signals.h1 : `Why teams switch to ${signals.name}`,
        `3 mistakes ${signals.name} helps you avoid`,
        `How ${signals.name} saves hours every week`,
      ],
      source: html ? 'html_signals' : 'domain_fallback',
      fetchWarning: fetchError,
    };

    const geminiKey = String(process.env.GEMINI_API_KEY || '').trim();
    if (geminiKey && (html || brief)) {
      for (const model of ['gemini-3-flash-preview', 'gemini-3.5-flash-lite']) {
        const gCtrl = new AbortController();
        const gTimer = setTimeout(() => gCtrl.abort('gemini_onboard_timeout'), 12000);
        try {
          const prompt = `Extract a clean social marketing Brand DNA JSON from this website data.
URL: ${urlCheck.url}
Title: ${signals.title}
H1: ${signals.h1}
H2s: ${signals.h2s.join(' | ')}
Meta Description: ${signals.description}
Price Hints: ${signals.priceHints.join(', ')}
User Brief: ${brief}

Return ONLY valid JSON:
{"name":"","category":"","tagline":"","audience":"","voiceRules":"","commentKeyword":"","featureBenefits":["","",""],"plainEnglishHooks":["","",""]}`;
          const gRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: gCtrl.signal,
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                  responseMimeType: 'application/json',
                  temperature: 0.3,
                  ...(!/lite/i.test(model) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
                },
              }),
            }
          );
          if (!gRes.ok) continue;
          const gData = await gRes.json().catch(() => null);
          const text = gData?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!text) continue;
          const parsed = JSON.parse(text);
          const nextName = sanitizePromptInput(String(parsed?.name || synthesized.name), 48);
          synthesized = {
            ...synthesized,
            name: nextName || synthesized.name,
            category: sanitizePromptInput(String(parsed?.category || synthesized.category), 48),
            tagline: sanitizePromptInput(String(parsed?.tagline || synthesized.tagline), 160),
            audience: sanitizePromptInput(String(parsed?.audience || synthesized.audience), 120),
            voiceRules: sanitizePromptInput(String(parsed?.voiceRules || synthesized.voiceRules), 180),
            commentKeyword: String(parsed?.commentKeyword || synthesized.commentKeyword).replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 12) || synthesized.commentKeyword,
            featureBenefits: Array.isArray(parsed?.featureBenefits) && parsed.featureBenefits.length >= 2
              ? parsed.featureBenefits.map((b) => sanitizePromptInput(String(b), 72)).filter(Boolean).slice(0, 3)
              : synthesized.featureBenefits,
            plainEnglishHooks: Array.isArray(parsed?.plainEnglishHooks) && parsed.plainEnglishHooks.length >= 2
              ? parsed.plainEnglishHooks.map((h) => sanitizePromptInput(String(h), 56)).filter(Boolean).slice(0, 3)
              : synthesized.plainEnglishHooks,
            source: `gemini:${model}`,
          };
          break;
        } catch {
          // continue to fallback model
        } finally {
          clearTimeout(gTimer);
        }
      }
    }

    const { starterCalendarSlots, starterSkus } = buildStarterOnboardingAssets(synthesized);
    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        brandDna: {
          ...synthesized,
          starterCalendarSlots,
          starterSkus,
        },
        priceHints: signals.priceHints,
      }),
    };
  }

  if (action === 'get_client_workspace') {
    if (!preAuth.authenticated || !preAuth.uid) {
      return { statusCode: 401, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Sign in required to load your cloud workspace.' }) };
    }
    const emptyWorkspace = { brands: {}, plans: [], rules: [], socialAccounts: {}, planTier: 'starter', usage: null, publishLog: [], onboardingCompletedAt: null, updatedAt: null };
    const sbUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    if (!sbUrl || !sbKey) {
      return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, persisted: false, workspace: emptyWorkspace }) };
    }
    const tenantPath = `autopilot-secrets/tenants/${sanitizeTenantUid(preAuth.uid)}.json`;
    const wRes = await fetch(`${sbUrl}/storage/v1/object/${tenantPath}`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
    }).catch(() => null);
    if (!wRes || !wRes.ok) {
      return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, persisted: true, workspace: emptyWorkspace }) };
    }
    const loaded = await wRes.json().catch(() => emptyWorkspace);
    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        persisted: true,
        workspace: {
          brands: loaded?.brands && typeof loaded.brands === 'object' ? loaded.brands : {},
          plans: Array.isArray(loaded?.plans) ? loaded.plans : [],
          rules: Array.isArray(loaded?.rules) ? loaded.rules : [],
          socialAccounts: loaded?.socialAccounts && typeof loaded.socialAccounts === 'object' ? loaded.socialAccounts : {},
          planTier: loaded?.planTier || 'starter',
          usage: loaded?.usage || null,
          publishLog: Array.isArray(loaded?.publishLog) ? loaded.publishLog.slice(-25) : [],
          onboardingCompletedAt: loaded?.onboardingCompletedAt || null,
          updatedAt: loaded?.updatedAt || null,
        },
      }),
    };
  }

  if (action === 'save_client_workspace') {
    if (!preAuth.authenticated || !preAuth.uid) {
      return { statusCode: 401, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Sign in required to save your cloud workspace.' }) };
    }
    const incomingBrands = body.brands && typeof body.brands === 'object' && !Array.isArray(body.brands) ? body.brands : null;
    const incomingAccounts = body.socialAccounts && typeof body.socialAccounts === 'object' && !Array.isArray(body.socialAccounts) ? body.socialAccounts : null;

    if (incomingBrands) {
      for (const [k, b] of Object.entries(incomingBrands)) {
        if (isInternalBrandId(k) || isInternalBrandId(b?.id) || isInternalBrandId(b?.name)) {
          return {
            statusCode: 403,
            headers: secHeaders,
            body: JSON.stringify({
              ok: false,
              adminRequired: true,
              error: 'Cannot modify SentAIent internal brands from a client workspace.',
            }),
          };
        }
      }
    }
    if (incomingAccounts) {
      for (const [k, acc] of Object.entries(incomingAccounts)) {
        if (isInternalBrandId(k) || isInternalBrandId(acc?.brandId) || isInternalBrandId(acc?.name)) {
          return {
            statusCode: 403,
            headers: secHeaders,
            body: JSON.stringify({
              ok: false,
              adminRequired: true,
              error: 'Cannot modify SentAIent internal brands from a client workspace.',
            }),
          };
        }
      }
    }

    const sbUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
    const sbKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    if (!sbUrl || !sbKey) {
      return { statusCode: 200, headers: secHeaders, body: JSON.stringify({ ok: true, persisted: false, workspace: null }) };
    }

    const tenantPath = `autopilot-secrets/tenants/${sanitizeTenantUid(preAuth.uid)}.json`;
    const headers = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };
    const prevRes = await fetch(`${sbUrl}/storage/v1/object/${tenantPath}`, { headers }).catch(() => null);
    const prev = prevRes && prevRes.ok ? await prevRes.json().catch(() => ({})) : {};

    const nextBrands = { ...(prev?.brands && typeof prev.brands === 'object' ? prev.brands : {}) };
    if (incomingBrands) {
      for (const [k, rawBrand] of Object.entries(incomingBrands)) {
        if (!rawBrand || typeof rawBrand !== 'object') continue;
        const safeKey = sanitizePromptInput(String(k), 64).toLowerCase().replace(/[^a-z0-9_-]/g, '');
        if (!safeKey || isInternalBrandId(safeKey)) continue;
        nextBrands[safeKey] = {
          ...rawBrand,
          id: safeKey,
          clientType: 'client',
          socialAccounts: { ...(rawBrand.socialAccounts || {}), alsoPostToDefault: false },
        };
      }
    }

    const nextSocialAccounts = { ...(prev?.socialAccounts && typeof prev.socialAccounts === 'object' ? prev.socialAccounts : {}) };
    if (incomingAccounts) {
      for (const [k, rawAcc] of Object.entries(incomingAccounts)) {
        if (!rawAcc || typeof rawAcc !== 'object') continue;
        const safeKey = sanitizePromptInput(String(k), 64).toLowerCase().replace(/[^a-z0-9_-]/g, '');
        if (!safeKey || isInternalBrandId(safeKey)) continue;
        nextSocialAccounts[safeKey] = { ...rawAcc, alsoPostToDefault: false };
      }
    }

    const nextWorkspace = {
      ownerUid: preAuth.uid,
      brands: nextBrands,
      plans: Array.isArray(body.plans) ? body.plans.slice(0, 30) : Array.isArray(prev?.plans) ? prev.plans : [],
      rules: Array.isArray(body.rules) ? body.rules.slice(0, 100) : Array.isArray(prev?.rules) ? prev.rules : [],
      socialAccounts: nextSocialAccounts,
      planTier: prev?.planTier || 'starter',
      usage: prev?.usage || null,
      publishLog: Array.isArray(prev?.publishLog) ? prev.publishLog : [],
      onboardingCompletedAt: body.onboardingCompletedAt || prev?.onboardingCompletedAt || null,
      updatedAt: new Date().toISOString(),
    };

    const upRes = await fetch(`${sbUrl}/storage/v1/object/${tenantPath}`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json', 'x-upsert': 'true' },
      body: JSON.stringify(nextWorkspace, null, 2),
    }).catch(() => null);

    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({ ok: Boolean(upRes && upRes.ok), persisted: Boolean(upRes && upRes.ok), workspace: nextWorkspace }),
    };
  }

  return {
    statusCode: 400,
    headers: secHeaders,
    body: JSON.stringify({ ok: false, error: 'Unsupported action.' }),
  };
};

exports._test = {
  isInternalBrandId,
  INTERNAL_SENTAIENT_BRAND_SLUGS,
  validatePublicHttpsUrl,
  extractBrandSignalsFromHtml,
  buildStarterOnboardingAssets,
};
