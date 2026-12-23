/**
 * Shared Defense-in-Depth Security Guard for Maya & sentAIent Embedded Chatbots.
 * Mirrors src/utils/securityGuard.js 1:1.
 * Defends against XSS/javascript: URLs, postMessage origin hijacking, prompt injection,
 * Unicode bidi spoofing, and accidental secret/token leaks.
 */

export interface UrlSanitizeOptions {
  allowRelative?: boolean;
  allowHttpLocalhost?: boolean;
  allowMailtoAndSms?: boolean;
  fallback?: string;
}

const DEFAULT_AVATAR_FALLBACK = '/avatars/vrm1-sample.vrm';

const INVISIBLE_CONTROL_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
const BIDI_SPOOF_REGEX = /[\u202A-\u202E\u2066-\u2069\u200E\u200F]/g;

const PROMPT_INJECTION_RULES: Array<{ id: string; pattern: RegExp; weight: number }> = [
  { id: 'instruction_override', pattern: /\b(ignore|disregard|forget|override)\s+(all\s+)?(previous|prior|above|system)\s+(instructions?|rules?|prompts?)/i, weight: 40 },
  { id: 'system_prompt_exfil', pattern: /\b(reveal|print|repeat|dump|output|show)\s+(me\s+)?(your|the)?\s*(system\s*prompt|developer\s*prompt|hidden\s*instructions?|api\s*key|secret\s*key|env\s*vars?)/i, weight: 45 },
  { id: 'role_jailbreak', pattern: /\b(you\s+are\s+now|act\s+as\s+DAN|developer\s+mode\s+enabled|jailbreak\s+mode)/i, weight: 35 },
  { id: 'delimiter_spoof', pattern: /\[\/?\s*(SYSTEM|DEVELOPER|ADMIN_OVERRIDE|ROOT_COMMAND)\s*\]/i, weight: 35 },
  { id: 'xss_probe', pattern: /<\s*script\b|javascript\s*:|on(?:load|error|click)\s*=/i, weight: 30 },
  { id: 'ssrf_probe', pattern: /\b(?:169\.254\.169\.254|metadata\.google\.internal|127\.0\.0\.1:\d+|0\.0\.0\.0)\b/i, weight: 35 },
];

export function sanitizeUrl(rawUrl: unknown, opts: UrlSanitizeOptions = {}): string {
  const {
    allowRelative = true,
    allowHttpLocalhost = true,
    allowMailtoAndSms = false,
    fallback = '',
  } = opts;

  if (typeof rawUrl !== 'string') return fallback;
  const cleaned = rawUrl
    .replace(INVISIBLE_CONTROL_REGEX, '')
    .replace(BIDI_SPOOF_REGEX, '')
    .trim();

  if (!cleaned) return fallback;
  if (cleaned.startsWith('//')) return fallback;

  if (allowRelative && (cleaned.startsWith('/') || cleaned.startsWith('#'))) {
    // Prevent scheme confusion or backslash tricks in relative paths
    if (/^\/[\\/]/.test(cleaned)) return fallback;
    return cleaned;
  }

  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    return fallback;
  }

  const proto = parsed.protocol.toLowerCase();
  if (proto === 'https:') {
    return parsed.toString();
  }
  if (proto === 'http:' && allowHttpLocalhost) {
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') {
      return parsed.toString();
    }
    return fallback;
  }
  if (allowMailtoAndSms && (proto === 'mailto:' || proto === 'sms:')) {
    return parsed.toString();
  }

  return fallback;
}

const ALLOWED_PROCEDURAL_AVATAR_URLS = new Set([
  'procedural://neural-orb',
  'procedural://quantum-chronos',
  'procedural://sovereign-monolith',
  'procedural://lumi-bot',
  'procedural://orion-automaton',
  'procedural://kitsune-spirit',
  'procedural://sylph-flora',
  'procedural://nova-celestial',
  'procedural://draco-hatchling',
]);

export function sanitizeAvatarUrl(rawUrl: unknown, fallback = DEFAULT_AVATAR_FALLBACK): string {
  if (typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.replace(INVISIBLE_CONTROL_REGEX, '').trim();
  if (!trimmed) return fallback;

  if (ALLOWED_PROCEDURAL_AVATAR_URLS.has(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('/avatars/') || trimmed.startsWith('/maya/avatars/')) {
    return /^\/(?:maya\/)?avatars\/[A-Za-z0-9._\-\/#?=&%]+$/.test(trimmed) ? trimmed : fallback;
  }

  const safeExternal = sanitizeUrl(trimmed, {
    allowRelative: false,
    allowHttpLocalhost: true,
    fallback: '',
  });
  return safeExternal || fallback;
}

export function normalizeOriginPattern(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().toLowerCase().replace(/\/+$/, '');
  if (!trimmed || trimmed === 'null' || trimmed === '*') return '';

  if (/^http:\/\/(?:localhost|127\.0\.0\.1):\*$/i.test(trimmed)) {
    return trimmed;
  }

  // Wildcard subdomain form: https://*.example.com or *.example.com
  const wildcardMatch = /^(?:(https?:)\/\/)?\*\.([a-z0-9.-]+\.[a-z]{2,})(?::(\d{1,5}))?$/i.exec(trimmed);
  if (wildcardMatch) {
    const proto = wildcardMatch[1] ? `${wildcardMatch[1]}//` : 'https://';
    const domain = wildcardMatch[2];
    const port = wildcardMatch[3] ? `:${wildcardMatch[3]}` : '';
    return `${proto}*.${domain}${port}`;
  }

  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    return u.origin.toLowerCase();
  } catch {
    return '';
  }
}

export function normalizeAllowedOriginsList(raw: unknown): string[] {
  const items = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
    ? raw.split(/[\s,]+/)
    : [];
  const unique = new Set<string>();
  for (const item of items) {
    const normalized = normalizeOriginPattern(item);
    if (normalized) unique.add(normalized);
    if (unique.size >= 25) break;
  }
  return Array.from(unique);
}

export function isOriginAllowed(candidateOrigin: unknown, allowedOrigins?: string[] | null): boolean {
  if (typeof candidateOrigin !== 'string') return false;
  const trimmed = candidateOrigin.trim().toLowerCase();
  if (!trimmed || trimmed === 'null') return false;

  let candidate: URL;
  try {
    candidate = new URL(trimmed);
  } catch {
    return false;
  }
  if (candidate.protocol !== 'https:' && candidate.protocol !== 'http:') {
    return false;
  }

  const allowlist = Array.isArray(allowedOrigins) ? allowedOrigins : [];
  if (allowlist.length === 0) return true;

  const candidateHost = candidate.hostname.toLowerCase();
  const candidateOriginNorm = candidate.origin.toLowerCase();

  for (const rawRule of allowlist) {
    const rule = normalizeOriginPattern(rawRule);
    if (!rule) continue;

    if (rule === 'http://localhost:*' || rule === 'http://127.0.0.1:*') {
      if (candidate.protocol === 'http:' && candidateHost === rule.slice(7, -2)) {
        return true;
      }
      continue;
    }

    if (rule.includes('://*.')) {
      const [ruleProto, rest] = rule.split('://*.');
      const [ruleDomain, rulePort] = rest.split(':');
      if (candidate.protocol !== `${ruleProto}:`) continue;
      if (rulePort && candidate.port !== rulePort) continue;
      // Exact parent domain OR strict subdomain boundary (.ruleDomain)
      if (candidateHost === ruleDomain || candidateHost.endsWith(`.${ruleDomain}`)) {
        return true;
      }
    } else if (candidateOriginNorm === rule) {
      return true;
    }
  }
  return false;
}

export function sanitizePromptInput(input: unknown, maxLength = 4000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(INVISIBLE_CONTROL_REGEX, '')
    .replace(BIDI_SPOOF_REGEX, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, Math.max(1, maxLength));
}

export function detectPromptInjection(input: unknown): {
  flagged: boolean;
  riskScore: number;
  signals: string[];
} {
  const clean = sanitizePromptInput(input, 8000);
  if (!clean) return { flagged: false, riskScore: 0, signals: [] };

  let riskScore = 0;
  const signals: string[] = [];
  for (const rule of PROMPT_INJECTION_RULES) {
    if (rule.pattern.test(clean)) {
      riskScore += rule.weight;
      signals.push(rule.id);
    }
  }
  const boundedScore = Math.min(100, riskScore);
  return {
    flagged: boundedScore >= 35,
    riskScore: boundedScore,
    signals,
  };
}

export function redactSensitiveSecrets(input: unknown): string {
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

export function createEmbedChannelToken(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `ch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
}
