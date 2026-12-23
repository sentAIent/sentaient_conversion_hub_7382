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
        }),
      };
    }

    const [plansRes, checkinsRes, prefsRes, runsRes, rulesRes, brandsRes, approvalsRes] = await Promise.all([
      sbFetch(cfg, 'autopilot_content_plans?select=*&order=created_at.desc&limit=12'),
      sbFetch(cfg, 'autopilot_checkin_prompts?select=*&order=created_at.desc&limit=10'),
      preAuth.isAdmin
        ? sbFetch(cfg, 'autopilot_notification_prefs?id=eq.owner_default&select=*&limit=1')
        : Promise.resolve({ data: [] }),
      sbFetch(cfg, 'autopilot_content?select=id,timestamp,brand_name,title,platform,status,overall_score,details&order=created_at.desc&limit=80'),
      sbFetch(cfg, 'autopilot_content_rules?select=*&order=priority.desc&limit=100'),
      sbFetch(cfg, 'autopilot_brand_profiles?select=*&order=id.asc&limit=50'),
      sbFetch(cfg, 'autopilot_approval_queue?select=*&order=created_at.desc&limit=40'),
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
  const READ_ONLY_ACTIONS = new Set(['get_schedule_config']);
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
      brandBlacklist,
      pausedUntil,
    };

    const sbUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.AUTOPILOT_LIBRARY_SUPABASE_URL || process.env.VITE_SUPABASE_URL || cfg.url || '').trim().replace(/\/+$/, '');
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

  return {
    statusCode: 400,
    headers: secHeaders,
    body: JSON.stringify({ ok: false, error: 'Unsupported action.' }),
  };
};
