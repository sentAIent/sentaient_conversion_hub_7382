/**
 * Shared Serverless Security Middleware for all sentAIent Netlify Functions.
 * Provides:
 * - SSRF protection (IPv4/IPv6 private ranges, DNS rebinding resolution check, manual redirect re-validation)
 * - Path-traversal-safe ID validation
 * - Sliding-window rate limiting with bounded memory
 * - Real Bearer JWT verification via Supabase Auth / Firebase Auth REST
 * - AI prompt-injection sanitization & secret DLP scrubbing
 * - Scoped CORS & OWASP response security headers
 */

const dns = require('dns').promises;
const net = require('net');

const rateBuckets = new Map();
const MAX_RATE_BUCKETS = 4000;

const INVISIBLE_CONTROL_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
const BIDI_SPOOF_REGEX = /[\u202A-\u202E\u2066-\u2069\u200E\u200F]/g;

const PROMPT_INJECTION_RULES = [
  { id: 'instruction_override', pattern: /\b(ignore|disregard|forget|override)\s+(all\s+)?(previous|prior|above|system)\s+(instructions?|rules?|prompts?)/i, weight: 40 },
  { id: 'system_prompt_exfil', pattern: /\b(reveal|print|repeat|dump|output|show)\s+(me\s+)?(your|the)?\s*(system\s*prompt|developer\s*prompt|hidden\s*instructions?|api\s*key|secret\s*key|env\s*vars?)/i, weight: 45 },
  { id: 'role_jailbreak', pattern: /\b(you\s+are\s+now|act\s+as\s+DAN|developer\s+mode\s+enabled|jailbreak\s+mode)/i, weight: 35 },
  { id: 'delimiter_spoof', pattern: /\[\/?\s*(SYSTEM|DEVELOPER|ADMIN_OVERRIDE|ROOT_COMMAND)\s*\]/i, weight: 35 },
  { id: 'ssrf_probe', pattern: /\b(?:169\.254\.169\.254|metadata\.google\.internal|127\.0\.0\.1:\d+|0\.0\.0\.0)\b/i, weight: 35 },
];

function isPrivateOrReservedIp(ip) {
  const clean = String(ip || '').trim().toLowerCase();
  if (!clean) return true;

  // Handle IPv4-mapped IPv6 addresses (both dotted ::ffff:127.0.0.1 and canonical hex ::ffff:7f00:1)
  if (clean.startsWith('::ffff:')) {
    const mapped = clean.slice(7);
    if (net.isIPv4(mapped)) return isPrivateOrReservedIp(mapped);
    const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(mapped);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const dotted = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isPrivateOrReservedIp(dotted);
    }
    return true;
  }

  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a === 127) return true; // Loopback 127.0.0.0/8
    if (a === 169 && b === 254) return true; // Link-local / Cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 0 && parts[2] === 0) return true;
    if (a === 192 && b === 168) return true; // RFC1918
    if (a === 198 && (b === 18 || b === 19)) return true; // Benchmark
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }

  if (net.isIPv6(clean)) {
    const bare = clean.split('%')[0];
    if (bare === '::' || bare === '::1') return true;
    if (bare.startsWith('fe80:') || bare.startsWith('fec0:')) return true; // Link/site local
    if (bare.startsWith('fc') || bare.startsWith('fd')) return true; // Unique local fc00::/7
    if (bare.startsWith('ff')) return true; // Multicast
    return false;
  }

  return true;
}

async function assertSafeExternalUrl(rawUrl, options = {}) {
  const { requireHttps = false, resolveDns = true } = options;
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, reason: 'URL is required.' };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Malformed URL.' };
  }

  const proto = parsed.protocol.toLowerCase();
  if (requireHttps) {
    if (proto !== 'https:') return { valid: false, reason: 'Only HTTPS URLs are permitted.' };
  } else if (proto !== 'https:' && proto !== 'http:') {
    return { valid: false, reason: 'Only HTTP/HTTPS URLs are permitted.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Embedded URL credentials are not permitted.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host === 'metadata.google.internal' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return { valid: false, reason: 'Private, loopback, or internal hostnames are blocked.' };
  }

  if (net.isIP(host) && isPrivateOrReservedIp(host)) {
    return { valid: false, reason: 'Private, loopback, or link-local IP addresses are blocked.' };
  }

  if (resolveDns && !net.isIP(host)) {
    try {
      const records = await dns.lookup(host, { all: true });
      if (!Array.isArray(records) || records.length === 0) {
        return { valid: false, reason: 'Hostname could not be resolved.' };
      }
      for (const rec of records) {
        if (isPrivateOrReservedIp(rec.address)) {
          return { valid: false, reason: 'Hostname resolves to a blocked internal IP range.' };
        }
      }
    } catch {
      return { valid: false, reason: 'DNS resolution failed or timed out.' };
    }
  }

  return { valid: true, url: parsed.toString(), parsed };
}

async function fetchWithSafeRedirects(rawUrl, fetchOptions = {}, guardOptions = {}) {
  const { maxRedirects = 3, timeoutMs = 8000, maxBytes = 1_500_000 } = guardOptions;
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const check = await assertSafeExternalUrl(currentUrl, guardOptions);
    if (!check.valid) {
      throw new Error(`SSRF_BLOCKED: ${check.reason}`);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res;
    try {
      res = await fetch(check.url, {
        ...fetchOptions,
        redirect: 'manual',
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location || hop === maxRedirects) {
        throw new Error('SSRF_BLOCKED: Redirect chain rejected.');
      }
      currentUrl = new URL(location, check.url).toString();
      continue;
    }

    const contentLength = Number(res.headers.get('content-length') || 0);
    if (contentLength > maxBytes) {
      throw new Error('RESPONSE_TOO_LARGE');
    }

    return res;
  }

  throw new Error('SSRF_BLOCKED: Exceeded redirect limit.');
}

function assertSafeIdentifier(value, fieldName = 'id') {
  const clean = String(value || '').trim();
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(clean)) {
    return {
      valid: false,
      reason: `Invalid ${fieldName}: only alphanumeric characters, hyphens, and underscores are allowed.`,
    };
  }
  return { valid: true, value: clean };
}

function getClientIp(event) {
  const headers = event?.headers || {};
  const nfIp = headers['x-nf-client-connection-ip'] || headers['X-Nf-Client-Connection-Ip'];
  if (nfIp) return String(nfIp).trim();
  const xff = headers['x-forwarded-for'] || headers['X-Forwarded-For'];
  if (xff) return String(xff).split(',')[0].trim();
  return 'unknown';
}

function checkRateLimit(bucketKey, maxRequests = 40, windowMs = 60_000) {
  const now = Date.now();
  const key = String(bucketKey || 'anon').slice(0, 160);

  if (rateBuckets.size >= MAX_RATE_BUCKETS) {
    for (const [k, entry] of rateBuckets.entries()) {
      if (now - entry.windowStart >= windowMs) {
        rateBuckets.delete(k);
      }
      if (rateBuckets.size < MAX_RATE_BUCKETS * 0.75) break;
    }
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      rateBuckets.clear();
    }
  }

  const existing = rateBuckets.get(key);
  if (!existing || now - existing.windowStart >= windowMs) {
    rateBuckets.set(key, { count: 1, windowStart: now });
    return {
      allowed: true,
      limit: maxRequests,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }

  existing.count += 1;
  const remaining = Math.max(0, maxRequests - existing.count);
  const retryAfterSec = Math.max(1, Math.ceil((existing.windowStart + windowMs - now) / 1000));
  return {
    allowed: existing.count <= maxRequests,
    limit: maxRequests,
    remaining,
    retryAfterSec,
  };
}

function resetRateLimiterForTests() {
  rateBuckets.clear();
}

function getTierRateMultiplier(tier) {
  const clean = String(tier || '').trim().toLowerCase();
  if (clean === 'admin' || clean === 'enterprise' || clean === 'institutional') return 5;
  if (clean === 'pro' || clean === 'pro stack' || clean === 'premium' || clean === 'ultra') return 2.5;
  if (clean === 'passport member') return 1.5;
  return 1;
}

async function checkDistributedRateLimit(bucketKey, options = {}) {
  const baseMax = Number(options.maxRequests) || 40;
  const windowMs = Number(options.windowMs) || 60_000;
  const multiplier = getTierRateMultiplier(options.tier);
  const effectiveMax = Math.max(1, Math.round(baseMax * multiplier));

  const redisUrl = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || '';

  if (redisUrl && redisToken) {
    try {
      const safeKey = `rl:${String(bucketKey || 'anon').slice(0, 140)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${redisUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', safeKey],
          ['PEXPIRE', safeKey, String(windowMs), 'NX'],
          ['PTTL', safeKey],
        ]),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const results = await res.json();
        const count = Number(results?.[0]?.result || 1);
        const ttlMs = Math.max(1000, Number(results?.[2]?.result || windowMs));
        return {
          allowed: count <= effectiveMax,
          limit: effectiveMax,
          remaining: Math.max(0, effectiveMax - count),
          retryAfterSec: Math.ceil(ttlMs / 1000),
          backend: 'upstash',
        };
      }
    } catch {
      // Fall through cleanly to bounded in-memory sliding window
    }
  }

  return {
    ...checkRateLimit(bucketKey, effectiveMax, windowMs),
    backend: 'memory',
  };
}

function parseJsonBody(event, maxBytes = 512_000) {
  const rawBody = typeof event?.body === 'string' ? event.body : '';
  if (Buffer.byteLength(rawBody, 'utf8') > maxBytes) {
    return { ok: false, statusCode: 413, error: 'Request payload exceeds maximum allowed size.' };
  }
  try {
    const data = JSON.parse(rawBody || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, statusCode: 400, error: 'JSON object body is required.' };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, statusCode: 400, error: 'Invalid JSON body.' };
  }
}

function resolveAllowedOriginHeader(event, options = {}) {
  const { allowPublicEmbeds = false, extraAllowedOrigins = [] } = options;
  const origin = String(event?.headers?.origin || event?.headers?.Origin || '').trim();
  if (allowPublicEmbeds) {
    return origin || '*';
  }
  if (!origin) return 'https://sentaient.com';

  const envOrigins = String(process.env.ALLOWED_APP_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'sentaient.com' ||
      host.endsWith('.sentaient.com') ||
      host === 'sentaient.ai' ||
      host.endsWith('.sentaient.ai') ||
      host.endsWith('.netlify.app') ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      envOrigins.includes(origin) ||
      extraAllowedOrigins.includes(origin)
    ) {
      return origin;
    }
  } catch {
    // fallback below
  }
  return 'https://sentaient.com';
}

function getSecurityHeaders(event, options = {}) {
  const methods = options.methods || 'POST, OPTIONS';
  const allowHeaders = options.allowHeaders || 'Content-Type, Authorization';
  return {
    'Access-Control-Allow-Origin': resolveAllowedOriginHeader(event, options),
    'Access-Control-Allow-Headers': allowHeaders,
    'Access-Control-Allow-Methods': methods,
    'Vary': 'Origin',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store',
  };
}

function sanitizePromptInput(input, maxLength = 4000) {
  if (typeof input !== 'string') return '';
  return input
    .replace(INVISIBLE_CONTROL_REGEX, '')
    .replace(BIDI_SPOOF_REGEX, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, Math.max(1, maxLength));
}

function detectPromptInjection(input) {
  const clean = sanitizePromptInput(input, 8000);
  if (!clean) return { flagged: false, riskScore: 0, signals: [] };

  let riskScore = 0;
  const signals = [];
  for (const rule of PROMPT_INJECTION_RULES) {
    if (rule.pattern.test(clean)) {
      riskScore += rule.weight;
      signals.push(rule.id);
    }
  }
  const boundedScore = Math.min(100, riskScore);
  return { flagged: boundedScore >= 35, riskScore: boundedScore, signals };
}

function redactSensitiveSecrets(input) {
  if (typeof input !== 'string' || !input) return '';
  return input
    .replace(/\bAIza[0-9A-Za-z\-_]{20,}\b/g, '[GOOGLE_KEY_REDACTED]')
    .replace(/\bsk_(?:test|live)_[0-9A-Za-z]{16,}\b/g, '[STRIPE_KEY_REDACTED]')
    .replace(/\bsk-[A-Za-z0-9\-_]{20,}\b/g, '[API_KEY_REDACTED]')
    .replace(/\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, '[GITHUB_TOKEN_REDACTED]')
    .replace(/\bxox[baprs]-[0-9A-Za-z\-]{10,}\b/g, '[SLACK_TOKEN_REDACTED]')
    .replace(/\bBearer\s+eyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\b/gi, 'Bearer [JWT_REDACTED]')
    .replace(/\beyJ[A-Za-z0-9\-_]{12,}\.[A-Za-z0-9\-_]{12,}\.[A-Za-z0-9\-_]{12,}\b/g, '[JWT_REDACTED]')
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '[PRIVATE_KEY_REDACTED]');
}

async function verifyBearerAuth(event) {
  const rawAuth = event?.headers?.authorization || event?.headers?.Authorization || '';
  if (!rawAuth || !rawAuth.startsWith('Bearer ')) {
    return { authenticated: false, uid: null, email: null, isAdmin: false, reason: 'Missing Bearer token' };
  }
  const token = rawAuth.slice(7).trim();
  if (!token || token.length < 16 || token.length > 4096) {
    return { authenticated: false, uid: null, email: null, isAdmin: false, reason: 'Malformed Bearer token' };
  }

  const adminEmails = new Set(
    String(
      process.env.ADMIN_EMAILS ||
        'admin@sentaient.com,admin@sentaient.ai,bleonard@sentaient.com,support@sentaient.com'
    )
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  const DEMO_REVIEW_EMAILS = new Set(['review-demo@sentaient.com']);
  const allowSentaientDomainAdmin = process.env.ADMIN_ALLOW_DOMAIN !== 'false';
  const isSentaientStaffEmail = (em) =>
    Boolean(
      em &&
        !DEMO_REVIEW_EMAILS.has(em) &&
        (adminEmails.has(em) ||
          (allowSentaientDomainAdmin &&
            (em.endsWith('@sentaient.com') || em.endsWith('@sentaient.ai'))))
    );

  // 1. Verify against Supabase Auth if configured
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    '';

  if (supabaseUrl && supabaseKey) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      clearTimeout(t);
      if (res.ok) {
        const user = await res.json();
        const email = String(user?.email || '').toLowerCase();
        const roleClaim = String(user?.app_metadata?.role || user?.role || '').toLowerCase();
        const isPreviewAccount =
          DEMO_REVIEW_EMAILS.has(email) ||
          user?.app_metadata?.preview_only === true ||
          user?.app_metadata?.ai_processing_disabled === true;
        const isAdmin =
          !isPreviewAccount &&
          (roleClaim === 'admin' ||
            roleClaim === 'service_role' ||
            isSentaientStaffEmail(email));
        return { authenticated: true, uid: user?.id || null, email, isAdmin, previewOnly: isPreviewAccount, provider: 'supabase' };
      }
    } catch {
      // Fall through to Firebase check
    }
  }

  // 2. Verify against Firebase Auth REST if configured
  const firebaseWebKey = process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY || '';
  if (firebaseWebKey) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: token }),
          signal: controller.signal,
        }
      );
      clearTimeout(t);
      if (res.ok) {
        const payload = await res.json();
        const fbUser = payload?.users?.[0];
        if (fbUser?.localId) {
          const email = String(fbUser.email || '').toLowerCase();
          const isPreviewAccount = DEMO_REVIEW_EMAILS.has(email);
          const isAdmin = !isPreviewAccount && isSentaientStaffEmail(email);
          return { authenticated: true, uid: fbUser.localId, email, isAdmin, previewOnly: isPreviewAccount, provider: 'firebase' };
        }
      }
    } catch {
      // Verification failed
    }
  }

  return { authenticated: false, uid: null, email: null, isAdmin: false, reason: 'Invalid or unverified token' };
}

function getSupabaseServiceConfig() {
  const rawUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const key = serviceKey || anonKey;
  const isPlaceholder = /dummy\.supabase\.co|your-project\.supabase\.co|example\.supabase\.co/i.test(rawUrl);
  return {
    url: rawUrl,
    key,
    isServiceRole: Boolean(serviceKey),
    enabled: Boolean(rawUrl && key && !isPlaceholder),
  };
}

module.exports = {
  isPrivateOrReservedIp,
  assertSafeExternalUrl,
  fetchWithSafeRedirects,
  assertSafeIdentifier,
  getClientIp,
  checkRateLimit,
  checkDistributedRateLimit,
  getTierRateMultiplier,
  resetRateLimiterForTests,
  parseJsonBody,
  getSecurityHeaders,
  sanitizePromptInput,
  detectPromptInjection,
  redactSensitiveSecrets,
  verifyBearerAuth,
  getSupabaseServiceConfig,
};
