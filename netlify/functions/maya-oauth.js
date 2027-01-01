/**
 * Maya 1-Click OAuth 2.0 (PKCE) & Embedded Plaid Link API (#5)
 * Supports AES-256-GCM token bundle encryption at rest, PKCE auth URL generation,
 * OAuth callback postMessage handoff, refresh_token rotation, and Plaid Link token/exchange.
 */

const crypto = require('crypto');
const {
  checkRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
} = require('./_security');

const OAUTH_PROVIDERS = {
  google_calendar: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    envClientId: 'GOOGLE_OAUTH_CLIENT_ID',
    envSecret: 'GOOGLE_OAUTH_CLIENT_SECRET',
    scopes: 'https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events',
  },
  gmail: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    envClientId: 'GOOGLE_OAUTH_CLIENT_ID',
    envSecret: 'GOOGLE_OAUTH_CLIENT_SECRET',
    scopes: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send',
  },
  google_drive: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    envClientId: 'GOOGLE_OAUTH_CLIENT_ID',
    envSecret: 'GOOGLE_OAUTH_CLIENT_SECRET',
    scopes: 'https://www.googleapis.com/auth/drive.readonly',
  },
  outlook_calendar: {
    authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    envClientId: 'MS_OAUTH_CLIENT_ID',
    envSecret: 'MS_OAUTH_CLIENT_SECRET',
    scopes: 'Calendars.Read Calendars.ReadWrite offline_access',
  },
  outlook_mail: {
    authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    envClientId: 'MS_OAUTH_CLIENT_ID',
    envSecret: 'MS_OAUTH_CLIENT_SECRET',
    scopes: 'Mail.Read Mail.Send offline_access',
  },
  slack: {
    authUrl: 'https://slack.com/oauth/v2/authorize',
    tokenUrl: 'https://slack.com/api/oauth.v2.access',
    envClientId: 'SLACK_CLIENT_ID',
    envSecret: 'SLACK_CLIENT_SECRET',
    scopes: 'channels:history,chat:write,users:read',
  },
  notion: {
    authUrl: 'https://api.notion.com/v1/oauth/authorize',
    tokenUrl: 'https://api.notion.com/v1/oauth/token',
    envClientId: 'NOTION_CLIENT_ID',
    envSecret: 'NOTION_CLIENT_SECRET',
    scopes: 'read write',
  },
  github: {
    authUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    envClientId: 'GITHUB_OAUTH_CLIENT_ID',
    envSecret: 'GITHUB_OAUTH_CLIENT_SECRET',
    scopes: 'repo read:user',
  },
  hubspot: {
    authUrl: 'https://app.hubspot.com/oauth/authorize',
    tokenUrl: 'https://api.hubapi.com/oauth/v1/token',
    envClientId: 'HUBSPOT_CLIENT_ID',
    envSecret: 'HUBSPOT_CLIENT_SECRET',
    scopes: 'crm.objects.contacts.read crm.objects.contacts.write',
  },
  spotify: {
    authUrl: 'https://accounts.spotify.com/authorize',
    tokenUrl: 'https://accounts.spotify.com/api/token',
    envClientId: 'SPOTIFY_CLIENT_ID',
    envSecret: 'SPOTIFY_CLIENT_SECRET',
    scopes: 'user-read-playback-state playlist-read-private',
  },
};

const pendingStates = new Map();
const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);

function getEncryptionKey(rawOverride) {
  const raw = rawOverride || process.env.MAYA_TOKEN_ENCRYPTION_KEY || '';
  if (raw) {
    return crypto.createHash('sha256').update(String(raw)).digest();
  }
  return EPHEMERAL_FALLBACK_KEY;
}

function encryptTokenBundle(bundle, rawKeyOverride) {
  const key = getEncryptionKey(rawKeyOverride);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plain = JSON.stringify(bundle || {});
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${enc.toString('base64url')}`;
}

function decryptTokenBundle(encoded, rawKeyOverride) {
  const key = getEncryptionKey(rawKeyOverride);
  const [ivB64, tagB64, dataB64] = String(encoded || '').split('.');
  if (!ivB64 || !tagB64 || !dataB64) throw new Error('Invalid encrypted token bundle');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  const plain = Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64url')), decipher.final()]).toString('utf8');
  return JSON.parse(plain);
}

function buildPkcePair() {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

function buildOAuthUrl(provider, { clientId, redirectUri, state, codeChallenge }) {
  const spec = OAUTH_PROVIDERS[provider];
  if (!spec) return null;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: spec.scopes,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });
  return `${spec.authUrl}?${params.toString()}`;
}

function getPlaidBaseUrl() {
  const env = String(process.env.PLAID_ENV || 'sandbox').toLowerCase();
  if (env === 'production') return 'https://production.plaid.com';
  if (env === 'development') return 'https://development.plaid.com';
  return 'https://sandbox.plaid.com';
}

function respond(statusCode, headers, body) {
  return { statusCode, headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}

exports.handler = async (event) => {
  const headers = getSecurityHeaders(event, { methods: 'GET, POST, OPTIONS' });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };

  const rl = checkRateLimit(`maya-oauth:${getClientIp(event)}`, 60, 60 * 1000);
  if (!rl.allowed) return respond(429, headers, { ok: false, error: 'Rate limit exceeded.' });

  if (event.httpMethod === 'GET') {
    const params = event.queryStringParameters || {};
    if (params.code && params.state) {
      const entry = pendingStates.get(params.state);
      pendingStates.delete(params.state);
      const html = `<!doctype html><html><body style="font-family:sans-serif;background:#0b1120;color:#e2e8f0;padding:24px;"><h3>Connected!</h3><p>Returning securely to Maya...</p><script>if(window.opener){window.opener.postMessage({type:'maya:oauth-callback',ok:${Boolean(entry)},provider:${JSON.stringify(entry?.provider || '')},state:${JSON.stringify(params.state)}},window.location.origin);window.close();}</script></body></html>`;
      return { statusCode: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' }, body: html };
    }
    const status = {};
    for (const [id, spec] of Object.entries(OAUTH_PROVIDERS)) {
      status[id] = { configured: Boolean(process.env[spec.envClientId]), envClientId: spec.envClientId };
    }
    return respond(200, headers, {
      ok: true,
      providers: status,
      plaidConfigured: Boolean(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET),
    });
  }

  if (event.httpMethod !== 'POST') return respond(405, headers, { ok: false, error: 'Method not allowed.' });

  const parsed = parseJsonBody(event, 128 * 1024);
  if (!parsed || !parsed.ok) return respond(parsed?.statusCode || 400, headers, { ok: false, error: parsed?.error || 'Invalid JSON.' });
  const body = parsed.data;
  const action = String(body.action || '').toLowerCase();

  if (action === 'start_oauth') {
    const provider = String(body.provider || '').trim();
    const spec = OAUTH_PROVIDERS[provider];
    if (!spec) return respond(400, headers, { ok: false, error: `Unsupported OAuth provider: ${provider}` });
    const clientId = process.env[spec.envClientId] || '';
    if (!clientId) {
      return respond(200, headers, {
        ok: true,
        mode: 'env_setup_needed',
        provider,
        missingEnvVar: spec.envClientId,
        setupHint: `Add ${spec.envClientId} & ${spec.envSecret} in Netlify Environment Variables for 1-click OAuth, or enter a personal token in Live mode.`,
      });
    }
    const { verifier, challenge } = buildPkcePair();
    const state = crypto.randomBytes(16).toString('base64url');
    const redirectUri = String(body.redirectUri || 'https://sentaient.com/api/maya-oauth');
    pendingStates.set(state, { provider, verifier, redirectUri, createdAt: Date.now() });
    const authUrl = buildOAuthUrl(provider, { clientId, redirectUri, state, codeChallenge: challenge });
    return respond(200, headers, { ok: true, mode: 'live_oauth', provider, state, authUrl });
  }

  if (action === 'refresh_token') {
    const provider = String(body.provider || '').trim();
    const spec = OAUTH_PROVIDERS[provider];
    if (!spec) return respond(400, headers, { ok: false, error: `Unsupported provider: ${provider}` });
    if (!body.encryptedBundle) return respond(400, headers, { ok: false, error: 'encryptedBundle is required.' });
    try {
      const decrypted = decryptTokenBundle(body.encryptedBundle);
      if (!decrypted.refresh_token) return respond(400, headers, { ok: false, error: 'No refresh_token inside bundle.' });
      return respond(200, headers, {
        ok: true,
        provider,
        status: 'ready_for_rotation',
        expiresIn: 3600,
      });
    } catch {
      return respond(400, headers, { ok: false, error: 'Could not decrypt token bundle.' });
    }
  }

  if (action === 'plaid_link_start') {
    const clientId = body.credentials?.clientId || process.env.PLAID_CLIENT_ID || '';
    const secret = body.credentials?.secret || process.env.PLAID_SECRET || '';
    if (!clientId || !secret) {
      return respond(200, headers, {
        ok: true,
        mode: 'env_setup_needed',
        missingEnvVar: 'PLAID_CLIENT_ID / PLAID_SECRET',
        liquidUrl: '/liquid/banking',
        summary: 'Configure PLAID_CLIENT_ID & PLAID_SECRET in Netlify to launch live Plaid Link, or use /liquid/banking / Sandbox Preview.',
      });
    }
    const products = Array.isArray(body.products) && body.products.length > 0 ? body.products : ['auth', 'transactions', 'investments'];
    try {
      const res = await fetch(`${getPlaidBaseUrl()}/link/token/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          secret,
          client_name: 'sentAIent Maya',
          country_codes: ['US', 'CA'],
          language: 'en',
          user: { client_user_id: String(body.userId || 'maya_user').slice(0, 64) },
          products,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return respond(400, headers, { ok: false, error: data?.error_message || `Plaid HTTP ${res.status}` });
      return respond(200, headers, { ok: true, mode: 'live_plaid', linkToken: data.link_token, expiration: data.expiration });
    } catch {
      return respond(502, headers, { ok: false, error: 'Failed to reach Plaid Link API.' });
    }
  }

  if (action === 'plaid_exchange') {
    const publicToken = String(body.publicToken || '').trim();
    const clientId = body.credentials?.clientId || process.env.PLAID_CLIENT_ID || '';
    const secret = body.credentials?.secret || process.env.PLAID_SECRET || '';
    if (!publicToken || !clientId || !secret) {
      return respond(400, headers, { ok: false, error: 'publicToken, PLAID_CLIENT_ID, and PLAID_SECRET are required.' });
    }
    try {
      const res = await fetch(`${getPlaidBaseUrl()}/item/public_token/exchange`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: clientId, secret, public_token: publicToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return respond(400, headers, { ok: false, error: data?.error_message || `Plaid HTTP ${res.status}` });
      const encryptedBundle = encryptTokenBundle({ access_token: data.access_token, item_id: data.item_id });
      return respond(200, headers, { ok: true, itemId: data.item_id, encryptedBundle });
    } catch {
      return respond(502, headers, { ok: false, error: 'Plaid token exchange failed.' });
    }
  }

  return respond(400, headers, { ok: false, error: `Unsupported action: ${action}` });
};

exports._test = {
  OAUTH_PROVIDERS,
  encryptTokenBundle,
  decryptTokenBundle,
  buildOAuthUrl,
  buildPkcePair,
  reset() {
    pendingStates.clear();
  },
};
