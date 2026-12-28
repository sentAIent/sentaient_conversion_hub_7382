/**
 * Maya Connected Apps & Institutions Serverless API
 * Handles:
 *  - GET  ?action=catalog_status&userId=... (provider env booleans + non-secret user metadata)
 *  - POST action: 'sync'                    (merges secret-free metadata + auditLog; optional Supabase maya_connections)
 *  - POST action: 'plaid_link_token'        (Plaid /link/token/create with auth, transactions, investments)
 *  - POST action: 'test_connection'         (lightweight live API ping / SSRF-safe webhook validation)
 *  - POST action: 'execute'                 (live API execution with approval_required gate on writes)
 *
 * Security: exact positional _security.js calls, strict SSRF protection,
 * ZERO secrets echoed in status/sync/audit responses.
 */

const {
  assertSafeExternalUrl,
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  getSupabaseServiceConfig,
  parseJsonBody,
} = require('./_security');

const MAX_USERS = 1000;
const MAX_AUDIT = 60;
const stateByUser = new Map();

const SECRET_KEYS = new Set([
  'accessToken',
  'apiKey',
  'apiSecret',
  'secret',
  'plaidAccessToken',
  'clientSecret',
  'webhookUrl',
  'refreshToken',
  'password',
  'token',
  'credentials',
]);

const WRITE_OPS = new Set([
  'create_event',
  'send_email',
  'post_message',
  'create_item',
  'fire_webhook',
]);

const FINANCIAL_WRITE_OPS = new Set([
  'stage_order',
  'stage_ach',
  'post_journal_entry',
]);

const PLAID_INVESTING_IDS = new Set([
  'plaid_investments',
  'charles_schwab',
  'fidelity_investments',
  'vanguard',
  'robinhood',
  'interactive_brokers',
  'etrade_morgan_stanley',
  'betterment',
  'wealthfront',
]);

const PLAID_BANKING_IDS = new Set([
  'plaid_banking',
  'chase_bank',
  'bank_of_america',
  'wells_fargo',
  'citibank',
  'american_express',
  'capital_one',
]);

const WEBHOOK_IDS = new Set([
  'slack',
  'microsoft_teams',
  'discord_webhook',
  'zapier_make_n8n',
]);

function stripSecrets(obj) {
  if (!obj || typeof obj !== 'object') return {};
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SECRET_KEYS.has(k)) continue;
    if (typeof v === 'string' && /^(sk_|pk_|rk_|ya29\.|ghp_|github_pat_|xoxb-|pat-|secret_|ntn_|lin_api_|access-(production|sandbox|development)-)/i.test(v.trim())) {
      continue;
    }
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      clean[k] = stripSecrets(v);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

function sanitizeUserId(raw) {
  return String(raw || 'local_default').trim().replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64) || 'local_default';
}

function getProviderEnvStatus() {
  return {
    plaid: Boolean(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET),
    alpaca: Boolean(process.env.ALPACA_API_KEY && process.env.ALPACA_API_SECRET),
    mercury: Boolean(process.env.MERCURY_API_TOKEN),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    google_calendar: Boolean(process.env.GOOGLE_CALENDAR_ACCESS_TOKEN),
    gmail: Boolean(process.env.GMAIL_ACCESS_TOKEN),
    google_drive: Boolean(process.env.GOOGLE_DRIVE_ACCESS_TOKEN || process.env.GOOGLE_CALENDAR_ACCESS_TOKEN),
    microsoft_graph: Boolean(process.env.MS_GRAPH_ACCESS_TOKEN),
    slack: Boolean(process.env.SLACK_WEBHOOK_URL || process.env.SLACK_BOT_TOKEN),
    notion: Boolean(process.env.NOTION_API_KEY),
    todoist: Boolean(process.env.TODOIST_API_TOKEN),
    linear: Boolean(process.env.LINEAR_API_KEY),
    hubspot: Boolean(process.env.HUBSPOT_ACCESS_TOKEN),
    github: Boolean(process.env.GITHUB_TOKEN),
    oura: Boolean(process.env.OURA_ACCESS_TOKEN),
    webhook: true,
  };
}

function getPlaidBaseUrl() {
  const env = String(process.env.PLAID_ENV || 'sandbox').toLowerCase();
  if (env === 'production') return 'https://production.plaid.com';
  if (env === 'development') return 'https://development.plaid.com';
  return 'https://sandbox.plaid.com';
}

function getRiskLevel(operation) {
  if (FINANCIAL_WRITE_OPS.has(operation)) return 'financial_sensitive';
  if (WRITE_OPS.has(operation)) return 'write';
  return 'read';
}

function enforceUserCap() {
  while (stateByUser.size >= MAX_USERS) {
    const oldest = stateByUser.keys().next().value;
    if (oldest === undefined) break;
    stateByUser.delete(oldest);
  }
}

async function readSupabase(userId) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return null;
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/maya_connections?user_id=eq.${encodeURIComponent(userId)}&select=user_id,payload,updated_at&limit=1`,
      { headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` } }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) && rows[0]?.payload ? rows[0].payload : null;
  } catch {
    return null;
  }
}

async function writeSupabase(userId, payload) {
  const cfg = getSupabaseServiceConfig();
  if (!cfg.enabled || typeof fetch !== 'function') return false;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/maya_connections?on_conflict=user_id`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({ user_id: userId, payload, updated_at: payload.updatedAt }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function getUserState(userId) {
  const remote = await readSupabase(userId);
  const local = stateByUser.get(userId) || { connections: {}, auditLog: [], updatedAt: new Date().toISOString() };
  if (!remote) return local;
  return {
    connections: { ...stripSecrets(remote.connections || {}), ...stripSecrets(local.connections || {}) },
    auditLog: [...(local.auditLog || []), ...(remote.auditLog || [])].slice(0, MAX_AUDIT),
    updatedAt: remote.updatedAt || local.updatedAt,
  };
}

async function saveUserState(userId, nextState) {
  if (!stateByUser.has(userId)) enforceUserCap();
  const payload = {
    connections: stripSecrets(nextState.connections || {}),
    auditLog: Array.isArray(nextState.auditLog) ? nextState.auditLog.slice(0, MAX_AUDIT) : [],
    updatedAt: new Date().toISOString(),
  };
  stateByUser.set(userId, payload);
  await writeSupabase(userId, payload);
  return payload;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 5000, fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { ...options, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

async function dispatchSafeWebhook(webhookUrl, bodyPayload, opts = {}) {
  const url = String(webhookUrl || '').trim();
  const check = await assertSafeExternalUrl(url, {
    requireHttps: true,
    resolveDns: opts.resolveDns !== false,
  });
  if (!check.valid) {
    return { ok: false, blocked: true, status: 'blocked', reason: check.reason };
  }
  const fetchImpl = opts.fetchFn || fetch;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'sentAIent-Maya-Connections/1.0' },
        body: JSON.stringify(bodyPayload),
        redirect: 'manual',
        signal: controller.signal,
      });
      return { ok: res.status >= 200 && res.status < 300, status: res.status >= 200 && res.status < 300 ? 'executed' : 'error', httpStatus: res.status };
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    return { ok: false, status: 'error', reason: err?.name === 'AbortError' ? 'Webhook timed out (4.5s)' : 'Webhook request failed' };
  }
}

async function createPlaidLinkToken(params = {}, credentials = {}, fetchImpl = fetch) {
  const clientId = credentials.clientId || process.env.PLAID_CLIENT_ID || '';
  const secret = credentials.secret || process.env.PLAID_SECRET || '';
  if (!clientId || !secret) {
    return {
      ok: true,
      status: 'not_configured',
      summary: 'Configure PLAID_CLIENT_ID and PLAID_SECRET (or open /liquid/banking) to initialize Plaid Link.',
      artifacts: { liquidUrl: '/liquid/banking' },
    };
  }
  const products = Array.isArray(params.products) && params.products.length > 0
    ? params.products
    : ['auth', 'transactions', 'investments'];
  const res = await fetchJsonWithTimeout(
    `${getPlaidBaseUrl()}/link/token/create`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        secret,
        client_name: 'sentAIent Maya Connected Apps',
        country_codes: ['US', 'CA'],
        language: 'en',
        user: { client_user_id: sanitizeUserId(params.userId || 'maya_user') },
        products,
      }),
    },
    6000,
    fetchImpl
  );
  if (!res.ok) {
    return { ok: false, status: 'error', summary: res.data?.error_message || `Plaid HTTP ${res.status}` };
  }
  return {
    ok: true,
    status: 'executed',
    summary: 'Initialized Plaid Link token for banking & investing institutions.',
    data: { expiration: res.data.expiration, requestId: res.data.request_id },
    artifacts: { linkToken: res.data.link_token, liquidUrl: '/liquid/banking' },
  };
}

async function runLiveProviderCall(appId, operation, params = {}, credentials = {}, opts = {}) {
  const fetchImpl = opts.fetchFn || fetch;

  // Webhooks (Slack / Teams / Discord / Zapier-Make-n8n)
  if (WEBHOOK_IDS.has(appId) && credentials.webhookUrl) {
    const check = await assertSafeExternalUrl(credentials.webhookUrl, {
      requireHttps: true,
      resolveDns: opts.resolveDns !== false,
    });
    if (!check.valid) {
      return { httpStatus: 400, ok: false, blocked: true, status: 'error', summary: `Blocked unsafe webhook URL: ${check.reason}` };
    }
    if (operation === 'test_connection') {
      return { ok: true, status: 'connected', summary: `Validated HTTPS webhook URL for ${appId} (SSRF check passed).` };
    }
    const text = String(params.body || params.text || params.summary || `Maya Connected Apps update for ${appId}`).slice(0, 1500);
    const payload = appId === 'discord_webhook' ? { content: text } : { text, source: 'sentaient_maya_connections', timestamp: new Date().toISOString() };
    const sent = await dispatchSafeWebhook(credentials.webhookUrl, payload, opts);
    return {
      ok: sent.ok,
      status: sent.status,
      summary: sent.ok ? `Delivered HTTPS webhook to ${appId}.` : (sent.reason || `Webhook returned HTTP ${sent.httpStatus}`),
    };
  }

  // Plaid Investing & Brokerages
  if (PLAID_INVESTING_IDS.has(appId)) {
    const clientId = credentials.clientId || process.env.PLAID_CLIENT_ID || '';
    const secret = credentials.secret || process.env.PLAID_SECRET || '';
    const accessToken = credentials.plaidAccessToken || process.env.PLAID_ACCESS_TOKEN || '';
    if (operation === 'create_plaid_link_token') {
      return createPlaidLinkToken({ ...params, products: ['investments'] }, credentials, fetchImpl);
    }
    if (!clientId || !secret || !accessToken) {
      return {
        ok: true,
        status: 'not_configured',
        summary: `Supply Plaid credentials (or link in /liquid/banking) for live ${appId} holdings.`,
        artifacts: { liquidUrl: '/liquid/banking' },
      };
    }
    const endpoint = operation === 'get_transactions' ? '/investments/transactions/get' : '/investments/holdings/get';
    const body = operation === 'get_transactions'
      ? {
          client_id: clientId,
          secret,
          access_token: accessToken,
          start_date: new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10),
          end_date: new Date().toISOString().slice(0, 10),
        }
      : { client_id: clientId, secret, access_token: accessToken };
    const res = await fetchJsonWithTimeout(
      `${getPlaidBaseUrl()}${endpoint}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
      6000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.error_message || `Plaid HTTP ${res.status}` };
    const count = operation === 'get_transactions'
      ? (res.data.investment_transactions || []).length
      : (res.data.holdings || []).length;
    return {
      ok: true,
      status: 'executed',
      summary: operation === 'get_transactions'
        ? `Fetched ${count} investment transaction(s) from ${appId} via Plaid.`
        : `Fetched ${count} live holding(s) across ${(res.data.accounts || []).length} account(s) from ${appId}.`,
      data: operation === 'get_transactions'
        ? { transactions: (res.data.investment_transactions || []).slice(0, 20) }
        : { accounts: res.data.accounts || [], holdings: (res.data.holdings || []).slice(0, 30) },
      artifacts: { liquidUrl: '/liquid/banking' },
    };
  }

  // Plaid Banking & Cards
  if (PLAID_BANKING_IDS.has(appId)) {
    const clientId = credentials.clientId || process.env.PLAID_CLIENT_ID || '';
    const secret = credentials.secret || process.env.PLAID_SECRET || '';
    const accessToken = credentials.plaidAccessToken || process.env.PLAID_ACCESS_TOKEN || '';
    if (operation === 'create_plaid_link_token') {
      return createPlaidLinkToken({ ...params, products: ['auth', 'transactions'] }, credentials, fetchImpl);
    }
    if (!clientId || !secret || !accessToken) {
      return {
        ok: true,
        status: 'not_configured',
        summary: `Supply Plaid credentials (or link in /liquid/banking) for live ${appId} balances.`,
        artifacts: { liquidUrl: '/liquid/banking' },
      };
    }
    const endpoint = operation === 'get_transactions' ? '/transactions/get' : '/accounts/balance/get';
    const body = operation === 'get_transactions'
      ? {
          client_id: clientId,
          secret,
          access_token: accessToken,
          start_date: new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10),
          end_date: new Date().toISOString().slice(0, 10),
          options: { count: 20 },
        }
      : { client_id: clientId, secret, access_token: accessToken };
    const res = await fetchJsonWithTimeout(
      `${getPlaidBaseUrl()}${endpoint}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
      6000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.error_message || `Plaid HTTP ${res.status}` };
    return {
      ok: true,
      status: 'executed',
      summary: operation === 'get_transactions'
        ? `Fetched ${(res.data.transactions || []).length} recent transaction(s) from ${appId}.`
        : `Fetched ${(res.data.accounts || []).length} live bank/card account balance(s) from ${appId}.`,
      data: res.data,
      artifacts: { liquidUrl: '/liquid/banking' },
    };
  }

  // Alpaca Markets (Paper & Live API)
  if (appId === 'alpaca_markets') {
    const key = credentials.apiKey || process.env.ALPACA_API_KEY || '';
    const secret = credentials.apiSecret || process.env.ALPACA_API_SECRET || '';
    if (!key || !secret) {
      return { ok: true, status: 'not_configured', summary: 'Provide Alpaca APCA-API-KEY-ID and APCA-API-SECRET-KEY.' };
    }
    const base = String(credentials.environment || 'paper').toLowerCase() === 'live'
      ? 'https://api.alpaca.markets'
      : 'https://paper-api.alpaca.markets';
    const headers = { 'APCA-API-KEY-ID': key, 'APCA-API-SECRET-KEY': secret };
    const acct = await fetchJsonWithTimeout(`${base}/v2/account`, { headers }, 5000, fetchImpl);
    if (!acct.ok) return { ok: false, status: 'error', summary: acct.data?.message || `Alpaca HTTP ${acct.status}` };
    if (operation === 'test_connection') {
      return { ok: true, status: 'connected', summary: `Connected Alpaca (${base.includes('paper') ? 'Paper' : 'Live'}) · Equity $${acct.data.equity || '0'}.` };
    }
    const pos = await fetchJsonWithTimeout(`${base}/v2/positions`, { headers }, 5000, fetchImpl);
    const positions = Array.isArray(pos.data) ? pos.data : [];
    return {
      ok: true,
      status: 'executed',
      summary: `Alpaca equity $${acct.data.equity || '0'} · Buying power $${acct.data.buying_power || '0'} · ${positions.length} open position(s).`,
      data: { equity: acct.data.equity, buyingPower: acct.data.buying_power, positions: positions.slice(0, 25) },
    };
  }

  // Mercury Business Banking
  if (appId === 'mercury_banking') {
    const token = credentials.apiKey || process.env.MERCURY_API_TOKEN || '';
    if (!token) return { ok: true, status: 'not_configured', summary: 'Provide a Mercury API Token for live treasury balances.' };
    const res = await fetchJsonWithTimeout(
      'https://api.mercury.com/api/v1/accounts',
      { headers: { Authorization: `Bearer ${token}` } },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.errors?.message || `Mercury HTTP ${res.status}` };
    const accounts = Array.isArray(res.data?.accounts) ? res.data.accounts : [];
    const total = accounts.reduce((s, a) => s + Number(a.currentBalance || 0), 0);
    return {
      ok: true,
      status: 'executed',
      summary: `Mercury live balance: $${total.toLocaleString()} across ${accounts.length} account(s).`,
      data: { totalBalance: total, accounts: accounts.map((a) => ({ id: a.id, name: a.name, currentBalance: a.currentBalance })) },
      artifacts: { liquidUrl: '/liquid/treasury' },
    };
  }

  // Stripe Revenue & Payouts
  if (appId === 'stripe_billing') {
    const key = credentials.apiKey || process.env.STRIPE_SECRET_KEY || '';
    if (!key) return { ok: true, status: 'not_configured', summary: 'Provide a Stripe Restricted Key (rk_live_...) to inspect live balance.' };
    const res = await fetchJsonWithTimeout(
      'https://api.stripe.com/v1/balance',
      { headers: { Authorization: `Bearer ${key}` } },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.error?.message || `Stripe HTTP ${res.status}` };
    return {
      ok: true,
      status: 'executed',
      summary: `Retrieved live Stripe available & pending balance.`,
      data: { available: res.data.available, pending: res.data.pending },
      artifacts: { liquidUrl: '/liquid/treasury' },
    };
  }

  // Google Calendar
  if (appId === 'google_calendar') {
    const token = credentials.accessToken || process.env.GOOGLE_CALENDAR_ACCESS_TOKEN || '';
    if (!token) return { ok: true, status: 'not_configured', summary: 'Provide a Google Calendar OAuth token for live events.' };
    const timeMin = encodeURIComponent(new Date().toISOString());
    const res = await fetchJsonWithTimeout(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&maxResults=10&singleEvents=true&orderBy=startTime`,
      { headers: { Authorization: `Bearer ${token}` } },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.error?.message || `Google Calendar HTTP ${res.status}` };
    const items = Array.isArray(res.data?.items) ? res.data.items : [];
    return {
      ok: true,
      status: 'executed',
      summary: `Fetched ${items.length} upcoming Google Calendar event(s).`,
      data: { events: items.map((e) => ({ summary: e.summary, start: e.start?.dateTime || e.start?.date })) },
    };
  }

  // Gmail
  if (appId === 'gmail') {
    const token = credentials.accessToken || process.env.GMAIL_ACCESS_TOKEN || '';
    if (!token) return { ok: true, status: 'not_configured', summary: 'Provide a Gmail OAuth token for live inbox triage.' };
    const res = await fetchJsonWithTimeout(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10',
      { headers: { Authorization: `Bearer ${token}` } },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.error?.message || `Gmail HTTP ${res.status}` };
    return {
      ok: true,
      status: 'executed',
      summary: `Fetched ${(res.data.messages || []).length} recent Gmail message ID(s).`,
      data: { messages: (res.data.messages || []).slice(0, 10) },
    };
  }

  // Google Drive
  if (appId === 'google_drive') {
    const token = credentials.accessToken || process.env.GOOGLE_DRIVE_ACCESS_TOKEN || process.env.GOOGLE_CALENDAR_ACCESS_TOKEN || '';
    if (!token) return { ok: true, status: 'not_configured', summary: 'Provide a Google Drive OAuth token.' };
    const res = await fetchJsonWithTimeout(
      'https://www.googleapis.com/drive/v3/files?pageSize=10&fields=files(id,name,mimeType,modifiedTime)',
      { headers: { Authorization: `Bearer ${token}` } },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.error?.message || `Google Drive HTTP ${res.status}` };
    return { ok: true, status: 'executed', summary: `Fetched ${(res.data.files || []).length} recent Google Drive file(s).`, data: { files: res.data.files || [] } };
  }

  // Microsoft Outlook Calendar & Mail
  if (appId === 'outlook_calendar' || appId === 'outlook_mail') {
    const token = credentials.accessToken || process.env.MS_GRAPH_ACCESS_TOKEN || '';
    if (!token) return { ok: true, status: 'not_configured', summary: 'Provide a Microsoft Graph OAuth token.' };
    const path = appId === 'outlook_calendar' ? '/me/events?$top=10' : '/me/messages?$top=10';
    const res = await fetchJsonWithTimeout(
      `https://graph.microsoft.com/v1.0${path}`,
      { headers: { Authorization: `Bearer ${token}` } },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.error?.message || `MS Graph HTTP ${res.status}` };
    return { ok: true, status: 'executed', summary: `Fetched ${(res.data.value || []).length} item(s) from Microsoft Graph.`, data: { items: res.data.value || [] } };
  }

  // Todoist
  if (appId === 'todoist') {
    const token = credentials.apiKey || process.env.TODOIST_API_TOKEN || '';
    if (!token) return { ok: true, status: 'not_configured', summary: 'Provide a Todoist API token.' };
    const res = await fetchJsonWithTimeout(
      'https://api.todoist.com/rest/v2/tasks',
      { headers: { Authorization: `Bearer ${token}` } },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: `Todoist HTTP ${res.status}` };
    const tasks = Array.isArray(res.data) ? res.data : [];
    return { ok: true, status: 'executed', summary: `Fetched ${tasks.length} active Todoist task(s).`, data: { tasks: tasks.slice(0, 15).map((t) => ({ id: t.id, content: t.content, due: t.due?.date })) } };
  }

  // Oura Ring
  if (appId === 'oura_ring') {
    const token = credentials.apiKey || process.env.OURA_ACCESS_TOKEN || '';
    if (!token) return { ok: true, status: 'not_configured', summary: 'Provide an Oura API v2 Personal Access Token.' };
    const today = new Date().toISOString().slice(0, 10);
    const start = new Date(Date.now() - 3 * 86400_000).toISOString().slice(0, 10);
    const res = await fetchJsonWithTimeout(
      `https://api.ouraring.com/v2/usercollection/daily_readiness?start_date=${start}&end_date=${today}`,
      { headers: { Authorization: `Bearer ${token}` } },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.detail || `Oura HTTP ${res.status}` };
    const rows = Array.isArray(res.data?.data) ? res.data.data : [];
    const latest = rows[rows.length - 1];
    return {
      ok: true,
      status: 'executed',
      summary: latest ? `Oura latest readiness score: ${latest.score}/100 (${latest.day}).` : 'Connected Oura Ring (no recent readiness rows).',
      data: { latest, rows },
    };
  }

  // GitHub
  if (appId === 'github') {
    const token = credentials.apiKey || process.env.GITHUB_TOKEN || '';
    const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'sentAIent-Maya-Connections' };
    if (token) headers.Authorization = `token ${token}`;
    const repo = credentials.accountLabel && credentials.accountLabel.includes('/')
      ? credentials.accountLabel.trim()
      : 'sentAIent/sentaient_conversion_hub_7382';
    const res = await fetchJsonWithTimeout(`https://api.github.com/repos/${repo}/pulls?state=open&per_page=5`, { headers }, 5000, fetchImpl);
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.message || `GitHub HTTP ${res.status}` };
    const pulls = Array.isArray(res.data) ? res.data : [];
    return { ok: true, status: 'executed', summary: `Fetched ${pulls.length} open PR(s) for ${repo}.`, data: { pulls: pulls.map((p) => ({ number: p.number, title: p.title, url: p.html_url })) } };
  }

  // HubSpot / Notion / Linear
  if (appId === 'hubspot') {
    const token = credentials.apiKey || process.env.HUBSPOT_ACCESS_TOKEN || '';
    if (!token) return { ok: true, status: 'not_configured', summary: 'Provide a HubSpot Private App token.' };
    const res = await fetchJsonWithTimeout(
      'https://api.hubapi.com/crm/v3/objects/contacts?limit=10',
      { headers: { Authorization: `Bearer ${token}` } },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.message || `HubSpot HTTP ${res.status}` };
    return { ok: true, status: 'executed', summary: `Fetched ${(res.data.results || []).length} HubSpot contact(s).`, data: { contacts: res.data.results || [] } };
  }

  if (appId === 'notion') {
    const token = credentials.apiKey || process.env.NOTION_API_KEY || '';
    if (!token) return { ok: true, status: 'not_configured', summary: 'Provide a Notion integration token.' };
    const res = await fetchJsonWithTimeout(
      'https://api.notion.com/v1/search',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'Notion-Version': '2022-06-28' },
        body: JSON.stringify({ page_size: 10 }),
      },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: res.data?.message || `Notion HTTP ${res.status}` };
    return { ok: true, status: 'executed', summary: `Fetched ${(res.data.results || []).length} Notion page(s)/database(s).`, data: { results: res.data.results || [] } };
  }

  if (appId === 'linear') {
    const key = credentials.apiKey || process.env.LINEAR_API_KEY || '';
    if (!key) return { ok: true, status: 'not_configured', summary: 'Provide a Linear API key.' };
    const res = await fetchJsonWithTimeout(
      'https://api.linear.app/graphql',
      {
        method: 'POST',
        headers: { Authorization: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: '{ issues(first: 10) { nodes { identifier title state { name } } } }' }),
      },
      5000,
      fetchImpl
    );
    if (!res.ok) return { ok: false, status: 'error', summary: `Linear HTTP ${res.status}` };
    const nodes = res.data?.data?.issues?.nodes || [];
    return { ok: true, status: 'executed', summary: `Fetched ${nodes.length} Linear issue(s).`, data: { issues: nodes } };
  }

  return {
    ok: true,
    status: 'not_configured',
    summary: `Live server connector for ${appId} requires OAuth setup or Sandbox Preview mode.`,
  };
}

function respond(statusCode, headers, body) {
  return {
    statusCode,
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };

  const rl = checkRateLimit(`maya-connections:${getClientIp(event)}`, 60, 60 * 1000);
  if (!rl.allowed) {
    return respond(429, headers, { ok: false, error: 'Rate limit exceeded. Please retry shortly.' });
  }

  if (event.httpMethod === 'GET') {
    const params = event.queryStringParameters || {};
    const action = String(params.action || 'catalog_status').toLowerCase();
    if (action !== 'catalog_status') return respond(400, headers, { ok: false, error: 'Unsupported GET action.' });
    const userId = sanitizeUserId(params.userId);
    const saved = await getUserState(userId);
    return respond(200, headers, {
      ok: true,
      userId,
      providers: getProviderEnvStatus(),
      connections: stripSecrets(saved.connections),
      auditLog: saved.auditLog,
      updatedAt: saved.updatedAt,
    });
  }

  if (event.httpMethod !== 'POST') return respond(405, headers, { ok: false, error: 'Method not allowed.' });

  const parsed = parseJsonBody(event, 256 * 1024);
  if (!parsed || !parsed.ok) {
    return respond(parsed?.statusCode || 400, headers, { ok: false, error: parsed?.error || 'Invalid JSON body.' });
  }
  const body = parsed.data;
  const action = String(body.action || '').toLowerCase();
  const userId = sanitizeUserId(body.userId);

  if (action === 'sync') {
    const existing = await getUserState(userId);
    const merged = await saveUserState(userId, {
      connections: { ...stripSecrets(existing.connections), ...stripSecrets(body.connections) },
      auditLog: Array.isArray(body.auditLog) ? body.auditLog : existing.auditLog,
    });
    return respond(200, headers, {
      ok: true,
      synced: true,
      userId,
      connections: merged.connections,
      auditLog: merged.auditLog,
      updatedAt: merged.updatedAt,
    });
  }

  if (action === 'plaid_link_token') {
    const outcome = await createPlaidLinkToken(body.params || {}, body.credentials || {});
    return respond(200, headers, outcome);
  }

  if (action === 'test_connection') {
    const appId = String(body.appId || '').trim();
    if (!appId) return respond(400, headers, { ok: false, error: 'appId is required.' });
    const outcome = await runLiveProviderCall(appId, 'test_connection', body.params || {}, body.credentials || {}, {
      resolveDns: process.env.NODE_ENV !== 'test',
    });
    return respond(outcome.httpStatus || 200, headers, { ...outcome, appId });
  }

  if (action === 'execute') {
    const appId = String(body.appId || '').trim();
    const operation = String(body.operation || 'read').trim();
    if (!appId) return respond(400, headers, { ok: false, error: 'appId is required.' });
    const riskLevel = getRiskLevel(operation);
    if (riskLevel !== 'read' && body.approved !== true) {
      return respond(200, headers, {
        ok: true,
        status: 'approval_required',
        appId,
        operation,
        riskLevel,
        summary: `Explicit approval required before executing ${appId}:${operation} (${riskLevel.replace('_', ' ')}).`,
      });
    }
    const outcome = await runLiveProviderCall(appId, operation, body.params || {}, body.credentials || {}, {
      resolveDns: process.env.NODE_ENV !== 'test',
    });
    return respond(outcome.httpStatus || 200, headers, { ...outcome, appId, operation, riskLevel });
  }

  return respond(400, headers, { ok: false, error: `Unsupported action: ${action}` });
};

exports._test = {
  stateByUser,
  stripSecrets,
  dispatchSafeWebhook,
  runLiveProviderCall,
  reset() {
    stateByUser.clear();
  },
};
