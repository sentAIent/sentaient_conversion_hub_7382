import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';
import { parseIdList, resolveBrandPlatformTargets } from './account-routing.mjs';
import {
  stripLinksForPlatform,
  buildFirstCommentText,
  buildDifferentiatedInstagramCaption,
  resolveNonCannibalizingIgPlacements,
  resolveMultiAccountIgPlacements,
  buildAiProvenanceXmp,
  buildLinkedinPlainDomainCta,
  replaceLinkedinCommentPromiseWithDomain,
  appendAutopilotCaptionDisclosure,
} from './platform-growth-rules.mjs';

const PLACEHOLDER_RE = /^(your[_-]|placeholder|dummy|xxx|test[_-]|replace[_-]|changeme|null$|undefined$)/i;
const DEFAULT_LINKEDIN_ORG_URN = 'urn:li:organization:103042291';
const DEFAULT_FACEBOOK_PAGE_ID = '215095011697482';
const DEFAULT_SUPABASE_PROJECT_URL = 'https://iutmwkcfbxtdxbsfnnio.supabase.co';
const META_GRAPH_VERSION = 'v21.0';

function getLinkedinApiVersion(env = process.env) {
  const override = String(env.LINKEDIN_API_VERSION || '').trim();
  if (/^\d{6}$/.test(override)) return override;
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 2);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${year}${month}`;
}

/**
 * Validates that a credential string looks real (non-empty, >= 8 chars, not a placeholder).
 */
export function isValidSecret(val) {
  const s = String(val ?? '').trim();
  if (!s || s.length < 8) return false;
  if (PLACEHOLDER_RE.test(s)) return false;
  return true;
}

function getMimeType(filePath) {
  const ext = path.extname(String(filePath || '')).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.mp4') return 'video/mp4';
  if (ext === '.mov') return 'video/quicktime';
  if (ext === '.webm') return 'video/webm';
  return 'image/png';
}

function getMetaToken(env = process.env) {
  if (isValidSecret(env.META_PAGE_ACCESS_TOKEN)) return env.META_PAGE_ACCESS_TOKEN.trim();
  if (isValidSecret(env.FACEBOOK_PAGE_ACCESS_TOKEN)) return env.FACEBOOK_PAGE_ACCESS_TOKEN.trim();
  if (isValidSecret(env.META_ACCESS_TOKEN)) return env.META_ACCESS_TOKEN.trim();
  return null;
}

function getInstagramToken(env = process.env) {
  if (isValidSecret(env.INSTAGRAM_ACCESS_TOKEN)) return env.INSTAGRAM_ACCESS_TOKEN.trim();
  return getMetaToken(env);
}

function normalizeLinkedinUrn(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (s.startsWith('urn:li:')) return s;
  if (/^\d+$/.test(s)) return `urn:li:organization:${s}`;
  return s;
}

/**
 * Inspects environment variables and reports readiness for all 7 direct official platform APIs.
 */
export function detectDirectPublishers(env = process.env) {
  const liTokenOk =
    isValidSecret(env.LINKEDIN_ACCESS_TOKEN) ||
    isValidSecret(env.LINKEDIN_ORG_ACCESS_TOKEN) ||
    isValidSecret(env.LINKEDIN_PERSONAL_ACCESS_TOKEN);
  const liAuthor =
    normalizeLinkedinUrn(env.LINKEDIN_AUTHOR_URN) ||
    normalizeLinkedinUrn(env.LINKEDIN_ORG_ID) ||
    (String(env.LINKEDIN_USE_PERSONAL || '').toLowerCase() === 'true' ? null : DEFAULT_LINKEDIN_ORG_URN);

  const metaToken = getMetaToken(env);
  const fbPageId = String(env.FACEBOOK_PAGE_ID || env.UPLOAD_POST_FACEBOOK_PAGE_ID || DEFAULT_FACEBOOK_PAGE_ID).trim();

  const igToken = getInstagramToken(env);
  const igIds = Array.from(
    new Set([
      ...parseIdList(env.INSTAGRAM_ALWAYS_PUBLISH_IDS || env.AUTOPILOT_INSTAGRAM_GLOBAL_IDS || ''),
      ...parseIdList(env.INSTAGRAM_ACCOUNT_ID || env.IG_USER_ID || ''),
    ])
  );
  const igReady = Boolean(igToken && igIds.length > 0);

  const bskyHandle = String(env.BLUESKY_HANDLE || '').trim();
  const bskyPass = env.BLUESKY_APP_PASSWORD;
  const bskyReady = Boolean(bskyHandle && isValidSecret(bskyPass) && !PLACEHOLDER_RE.test(bskyHandle));

  const ytReady = Boolean(
    isValidSecret(env.YOUTUBE_CLIENT_ID) &&
    isValidSecret(env.YOUTUBE_CLIENT_SECRET) &&
    isValidSecret(env.YOUTUBE_REFRESH_TOKEN)
  );

  const xOauth2RefreshReady = Boolean(
    isValidSecret(env.X_CLIENT_ID) &&
    isValidSecret(env.X_REFRESH_TOKEN)
  );
  const xOauth1Ready = Boolean(
    isValidSecret(env.X_API_KEY) &&
    isValidSecret(env.X_API_KEY_SECRET) &&
    isValidSecret(env.X_ACCESS_TOKEN) &&
    isValidSecret(env.X_ACCESS_TOKEN_SECRET)
  );
  const xBearerReady = isValidSecret(env.X_ACCESS_TOKEN) && !isValidSecret(env.X_ACCESS_TOKEN_SECRET);
  const xReady = xOauth2RefreshReady || xOauth1Ready || xBearerReady;

  const tgChatId = String(env.TELEGRAM_CHAT_ID || '').trim();
  const tgReady = Boolean(isValidSecret(env.TELEGRAM_BOT_TOKEN) && tgChatId && !PLACEHOLDER_RE.test(tgChatId));

  const ttRefreshReady = Boolean(
    isValidSecret(env.TIKTOK_CLIENT_KEY) &&
    isValidSecret(env.TIKTOK_CLIENT_SECRET) &&
    isValidSecret(env.TIKTOK_REFRESH_TOKEN)
  );
  const ttBearerReady = isValidSecret(env.TIKTOK_ACCESS_TOKEN);
  const ttReady = ttRefreshReady || ttBearerReady;
  const ttPostMode = String(env.TIKTOK_POST_MODE || 'direct').trim().toLowerCase();
  const ttPrivacy = String(env.TIKTOK_PRIVACY_LEVEL || 'PUBLIC_TO_EVERYONE').trim().toUpperCase();

  const statuses = {
    linkedin: {
      ready: liTokenOk,
      mode: liTokenOk ? 'direct_linkedin_api' : 'unconfigured',
      missingVars: liTokenOk ? [] : ['LINKEDIN_ACCESS_TOKEN'],
      notes: liAuthor ? `Target author: ${liAuthor}` : 'Resolves personal member URN via /v2/userinfo',
    },
    facebook: {
      ready: Boolean(metaToken && fbPageId),
      mode: metaToken && fbPageId ? 'direct_meta_graph' : 'unconfigured',
      missingVars: [
        ...(metaToken ? [] : ['META_PAGE_ACCESS_TOKEN']),
        ...(fbPageId ? [] : ['FACEBOOK_PAGE_ID']),
      ],
      notes: `Target Facebook Page ID: ${fbPageId}`,
    },
    instagram: {
      ready: igReady,
      mode: igReady ? 'direct_meta_graph' : 'unconfigured',
      missingVars: [
        ...(igToken ? [] : ['META_PAGE_ACCESS_TOKEN']),
        ...(igIds.length > 0 ? [] : ['INSTAGRAM_ALWAYS_PUBLISH_IDS / INSTAGRAM_ACCOUNT_ID']),
      ],
      notes: igReady
        ? `Global IG target(s): ${igIds.join(', ')} (+ app-specific accounts via brand routing)`
        : 'Requires Meta Page token + IG Business/Creator Account ID(s)',
    },
    bluesky: {
      ready: bskyReady,
      mode: bskyReady ? 'direct_atproto' : 'unconfigured',
      missingVars: [
        ...(bskyHandle && !PLACEHOLDER_RE.test(bskyHandle) ? [] : ['BLUESKY_HANDLE']),
        ...(isValidSecret(bskyPass) ? [] : ['BLUESKY_APP_PASSWORD']),
      ],
      notes: bskyReady ? `Handle: ${bskyHandle}` : '1-minute setup via Bluesky Settings -> App Passwords',
    },
    youtube: {
      ready: ytReady,
      mode: ytReady ? 'direct_youtube_api' : 'unconfigured',
      missingVars: [
        ...(isValidSecret(env.YOUTUBE_CLIENT_ID) ? [] : ['YOUTUBE_CLIENT_ID']),
        ...(isValidSecret(env.YOUTUBE_CLIENT_SECRET) ? [] : ['YOUTUBE_CLIENT_SECRET']),
        ...(isValidSecret(env.YOUTUBE_REFRESH_TOKEN) ? [] : ['YOUTUBE_REFRESH_TOKEN']),
      ],
      notes: '10,000 free quota units/day (~6 Shorts/day)',
    },
    x: {
      ready: xReady,
      mode: xOauth2RefreshReady
        ? 'direct_x_oauth2_refresh'
        : xOauth1Ready
        ? 'direct_x_oauth1a'
        : xBearerReady
        ? 'direct_x_oauth2'
        : 'unconfigured',
      missingVars: xReady ? [] : ['X_CLIENT_ID', 'X_CLIENT_SECRET', 'X_REFRESH_TOKEN'],
      notes: xOauth2RefreshReady
        ? 'OAuth 2.0 Refresh Token ready (auto-refreshes & persists rotated tokens)'
        : xOauth1Ready
        ? 'Permanent OAuth 1.0a keys ready'
        : xBearerReady
        ? 'OAuth 2.0 Bearer token configured'
        : 'Paste X_CLIENT_ID, X_CLIENT_SECRET (if confidential), and X_REFRESH_TOKEN from console.x.com',
    },
    telegram: {
      ready: tgReady,
      mode: tgReady ? 'direct_telegram_bot' : 'unconfigured',
      missingVars: [
        ...(isValidSecret(env.TELEGRAM_BOT_TOKEN) ? [] : ['TELEGRAM_BOT_TOKEN']),
        ...(tgChatId && !PLACEHOLDER_RE.test(tgChatId) ? [] : ['TELEGRAM_CHAT_ID']),
      ],
      notes: tgReady ? `Chat ID: ${tgChatId}` : 'Unlimited free channel/group posts via BotFather',
    },
    tiktok: {
      ready: ttReady,
      mode: ttRefreshReady ? 'direct_tiktok_oauth2_refresh' : ttBearerReady ? 'direct_tiktok_oauth2' : 'unconfigured',
      missingVars: ttReady ? [] : ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET', 'TIKTOK_REFRESH_TOKEN'],
      notes: ttReady
        ? `Mode: ${ttPostMode}, Privacy: ${ttPrivacy} (auto-refreshes & persists rotated tokens)`
        : 'Add TIKTOK_CLIENT_KEY + TIKTOK_CLIENT_SECRET, then run: npm --prefix autopilot/publisher run tiktok:auth',
    },
  };

  const readyPlatforms = Object.entries(statuses)
    .filter(([, s]) => s.ready)
    .map(([platform]) => platform);

  return { readyPlatforms, statuses };
}

/**
 * Uploads a local card image or video to a public HTTPS URL (required by Instagram Graph API).
 * Supports AUTOPILOT_PUBLIC_MEDIA_BASE_URL or Supabase Storage public buckets.
 */
async function uploadPhotoViaMetaCdnFallback({ filePath, env = process.env } = {}) {
  const token = getMetaToken(env);
  const pageId = String(env.FACEBOOK_PAGE_ID || env.UPLOAD_POST_FACEBOOK_PAGE_ID || DEFAULT_FACEBOOK_PAGE_ID).trim();
  const ext = path.extname(filePath || '').toLowerCase();
  const isImage = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);
  if (!token || !pageId || !isImage) return null;
  try {
    const pageToken = await resolveFacebookPageAccessToken(token, pageId);
    const fd = new FormData();
    fd.append('access_token', pageToken);
    fd.append('published', 'false');
    fd.append('temporary', 'true');
    fd.append('source', new Blob([fs.readFileSync(filePath)], { type: getMimeType(filePath) }), path.basename(filePath));
    const upRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${pageId}/photos`, {
      method: 'POST',
      body: fd,
    });
    const upData = await upRes.json().catch(() => null);
    if (!upRes.ok || !upData?.id) return null;
    const infoRes = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${upData.id}?fields=images&access_token=${encodeURIComponent(pageToken)}`
    );
    const infoData = await infoRes.json().catch(() => null);
    const images = Array.isArray(infoData?.images) ? [...infoData.images].sort((a, b) => (b.width || 0) - (a.width || 0)) : [];
    const bestUrl = images[0]?.source;
    if (bestUrl && /^https:\/\//i.test(bestUrl)) {
      return { ok: true, url: bestUrl, provider: 'meta_cdn_unpublished_photo' };
    }
    return null;
  } catch {
    return null;
  }
}

export async function uploadMediaToPublicUrl({ filePath, runId = `ap_${Date.now()}`, env = process.env } = {}) {
  if (!filePath || !fs.existsSync(filePath)) {
    return { ok: false, url: null, provider: 'missing_file', error: `File not found: ${filePath}` };
  }

  const fileName = path.basename(filePath);
  const publicBase = String(env.AUTOPILOT_PUBLIC_MEDIA_BASE_URL || '').trim().replace(/\/+$/, '');
  if (publicBase && /^https:\/\//i.test(publicBase)) {
    return {
      ok: true,
      url: `${publicBase}/${encodeURIComponent(runId)}/${encodeURIComponent(fileName)}`,
      provider: 'configured_base_url',
    };
  }

  const supabaseUrl =
    env.NEXT_PUBLIC_SUPABASE_URL ||
    env.SUPABASE_URL ||
    env.AUTOPILOT_LIBRARY_SUPABASE_URL ||
    env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_PROJECT_URL;
  const supabaseKey =
    env.SUPABASE_SECRET_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_SERVICE_KEY ||
    env.SUPABASE_KEY ||
    env.AUTOPILOT_LIBRARY_SUPABASE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let sbError = null;
  if (isValidSecret(supabaseKey) && supabaseUrl && !supabaseUrl.includes('dummy.supabase.co')) {
    const bucket = String(env.AUTOPILOT_MEDIA_BUCKET || 'autopilot-media').trim();
    const objectKey = `${runId}/${fileName}`;
    const mimeType = getMimeType(filePath);
    const bytes = fs.readFileSync(filePath);

    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      let { error: uploadErr } = await supabase.storage
        .from(bucket)
        .upload(objectKey, bytes, { contentType: mimeType, upsert: true });

      if (uploadErr && /bucket.*not.*found/i.test(uploadErr.message || '')) {
        await supabase.storage.createBucket(bucket, { public: true }).catch(() => {});
        const retry = await supabase.storage
          .from(bucket)
          .upload(objectKey, bytes, { contentType: mimeType, upsert: true });
        uploadErr = retry.error;
      }

      if (!uploadErr) {
        const { data } = supabase.storage.from(bucket).getPublicUrl(objectKey);
        if (data?.publicUrl) {
          return { ok: true, url: data.publicUrl, provider: `supabase_storage:${bucket}` };
        }
        sbError = 'Supabase did not return a publicUrl.';
      } else {
        sbError = uploadErr.message;
      }
    } catch (err) {
      sbError = err?.message || String(err);
    }
  } else {
    sbError = 'Supabase storage credentials missing.';
  }

  // Zero-failure Meta CDN fallback for image uploads (guarantees IG Posts & Stories work even if Supabase keys are absent in CI)
  const metaFallback = await uploadPhotoViaMetaCdnFallback({ filePath, env });
  if (metaFallback?.ok && metaFallback.url) {
    console.warn(`[DirectPublishers] Supabase storage unavailable (${sbError}); used Meta CDN unpublished photo fallback for ${fileName}.`);
    return metaFallback;
  }

  return {
    ok: false,
    url: null,
    provider: 'no_storage_configured',
    error: `Instagram Graph API requires a public HTTPS media URL. ${sbError || 'Configure SUPABASE_SECRET_KEY (sb_secret_...) or AUTOPILOT_PUBLIC_MEDIA_BASE_URL.'}`,
  };
}

function isLinkedinPersonalTarget(raw) {
  const s = String(raw || '').trim();
  return /^(personal|me|self)$/i.test(s) || /^urn:li:person:/i.test(s);
}

async function resolveLinkedinAuthorUrn(token, env) {
  const pausePersonal = String(env.LINKEDIN_PAUSE_PERSONAL || '').trim().toLowerCase() === 'true';
  const explicit = normalizeLinkedinUrn(env.LINKEDIN_AUTHOR_URN) || normalizeLinkedinUrn(env.LINKEDIN_ORG_ID);
  if (explicit && !(pausePersonal && isLinkedinPersonalTarget(explicit))) return explicit;
  if (pausePersonal) {
    return normalizeLinkedinUrn(env.LINKEDIN_ORG_ID) || DEFAULT_LINKEDIN_ORG_URN;
  }
  if (String(env.LINKEDIN_USE_PERSONAL || '').toLowerCase() === 'true') {
    const res = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.sub) return `urn:li:person:${data.sub}`;
    }
  }
  return DEFAULT_LINKEDIN_ORG_URN;
}

/**
 * Resolves one or more LinkedIn author URNs (organization and/or personal profile)
 * supporting dual-account fan-out when LINKEDIN_POST_BOTH=true or brand-accounts.json
 * specifies both an organization URN and "personal". Honors LINKEDIN_PAUSE_PERSONAL=true
 * as a hard block against personal profile posting.
 */
export async function resolveLinkedinAuthorUrns(token, env = process.env, routing = null) {
  const pausePersonal = String(env.LINKEDIN_PAUSE_PERSONAL || '').trim().toLowerCase() === 'true';
  const rawTargets = Array.isArray(routing?.targets) ? [...routing.targets] : [];
  const postBoth = !pausePersonal && String(env.LINKEDIN_POST_BOTH || '').toLowerCase() === 'true';
  if (postBoth) {
    const orgDefault =
      normalizeLinkedinUrn(env.LINKEDIN_ORG_ID) ||
      normalizeLinkedinUrn(env.LINKEDIN_AUTHOR_URN) ||
      DEFAULT_LINKEDIN_ORG_URN;
    if (!rawTargets.some((t) => /^urn:li:organization:/i.test(String(t)) || /^\d+$/.test(String(t)))) {
      rawTargets.unshift(orgDefault);
    }
    if (!rawTargets.some((t) => isLinkedinPersonalTarget(t))) {
      rawTargets.push('personal');
    }
  }

  const effectiveTargets = rawTargets.length > 0 ? rawTargets : [await resolveLinkedinAuthorUrn(token, env)];
  const personalLookupToken =
    (isValidSecret(env.LINKEDIN_PERSONAL_ACCESS_TOKEN) && env.LINKEDIN_PERSONAL_ACCESS_TOKEN.trim()) ||
    (isValidSecret(env.LINKEDIN_ACCESS_TOKEN) && env.LINKEDIN_ACCESS_TOKEN.trim()) ||
    token;
  let cachedPersonUrn = null;
  const resolvePersonal = async () => {
    if (cachedPersonUrn) return cachedPersonUrn;
    const res = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${personalLookupToken}` },
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.sub) {
        cachedPersonUrn = `urn:li:person:${data.sub}`;
        return cachedPersonUrn;
      }
    }
    return null;
  };

  const resolved = [];
  for (const raw of effectiveTargets) {
    const tokenStr = String(raw || '').trim();
    if (!tokenStr) continue;
    if (isLinkedinPersonalTarget(tokenStr)) {
      if (pausePersonal) continue;
      if (/^(personal|me|self)$/i.test(tokenStr)) {
        const personUrn = await resolvePersonal();
        if (personUrn && !resolved.includes(personUrn)) resolved.push(personUrn);
        continue;
      }
    }
    const normalized = normalizeLinkedinUrn(tokenStr);
    if (normalized && !resolved.includes(normalized)) {
      resolved.push(normalized);
    }
  }

  return resolved.length > 0 ? resolved : [await resolveLinkedinAuthorUrn(token, env)];
}

const LINKEDIN_COMMENT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function getLinkedinCommentCachePath(env = process.env) {
  if (env.LINKEDIN_COMMENT_CACHE_PATH) {
    return String(env.LINKEDIN_COMMENT_CACHE_PATH).trim();
  }
  if (process.env.NODE_TEST_CONTEXT) {
    return null;
  }
  return path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..',
    'logs',
    'linkedin-comment-capability.json'
  );
}

function readLinkedinCommentCapabilityCache(env = process.env) {
  const cachePath = getLinkedinCommentCachePath(env);
  if (!cachePath || !fs.existsSync(cachePath)) return {};
  try {
    const parsed = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLinkedinCommentCapabilityCache(accountType, entry, env = process.env) {
  const cachePath = getLinkedinCommentCachePath(env);
  if (!cachePath) return;
  try {
    const current = readLinkedinCommentCapabilityCache(env);
    const next = { ...current, [accountType]: entry };
    fs.mkdirSync(path.dirname(cachePath), { recursive: true });
    fs.writeFileSync(cachePath, JSON.stringify(next, null, 2));
  } catch {
    // Non-fatal cache write failure
  }
}

function resolveLinkedinAllowFirstComment(accountType, env = process.env) {
  const explicit = String(env.LINKEDIN_FIRST_COMMENT_ENABLED || '').trim().toLowerCase();
  if (explicit === 'false') return false;
  if (explicit === 'true') return true;
  const cache = readLinkedinCommentCapabilityCache(env);
  const rec = cache[accountType];
  if (!rec || !rec.checkedAt) return true;
  const ageMs = Date.now() - Date.parse(rec.checkedAt);
  if (!Number.isFinite(ageMs) || ageMs > LINKEDIN_COMMENT_CACHE_TTL_MS) return true;
  return rec.canComment !== false;
}

/**
 * Generates a distinct founder-voice LinkedIn variant for personal profile cross-posting
 * so Company Page and Personal Profile never publish identical duplicate copy simultaneously.
 */
export function buildPersonalLinkedInVariant(baseCommentary, { brand, copy, allowFirstComment = true } = {}) {
  const brandName = brand?.name || 'SentAIent';
  const brandId = brand?.id || 'sentaient';
  const primaryWebUrl = copy?.primaryWebUrl || brand?.webUrl || '';
  const base = stripLinksForPlatform(String(baseCommentary || '').trim(), {
    platform: 'linkedin',
    brandName,
    brandId,
    allowFirstComment,
    primaryWebUrl,
  });
  if (!base) return '';

  const tags = [];
  const addTag = (tag) => {
    const t = String(tag || '').trim();
    if (t && !tags.some((x) => x.toLowerCase() === t.toLowerCase())) {
      tags.push(t);
    }
  };

  const bodyLines = [];
  for (const rawLine of base.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line) continue;

    // Collect standalone hashtag-only lines
    if (/^(#[A-Za-z0-9_]+\s*)+$/.test(line)) {
      line.match(/#[A-Za-z0-9_]+/g)?.forEach(addTag);
      continue;
    }

    // Extract trailing inline hashtags from the end of a body line
    const trailingTags = line.match(/(?:\s+#[A-Za-z0-9_]+)+\s*$/);
    if (trailingTags) {
      trailingTags[0].match(/#[A-Za-z0-9_]+/g)?.forEach(addTag);
      line = line.slice(0, trailingTags.index).trim();
    }

    // Strip inline disclosure, comment-promise, plain-domain CTA, and bare URLs
    line = line
      .replace(/\s*produced by autopilot ai\.?\s*/gi, ' ')
      .replace(/\s*link in the (?:first )?comments?(?: below)?\.?\s*/gi, ' ')
      .replace(/\s*explore .+ live in your browser:\s*\S+\s*/gi, ' ')
      .replace(/\s*https?:\/\/\S+\s*/gi, ' ')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();

    if (line) bodyLines.push(line);
  }

  const hookLine = copy?.hook ? String(copy.hook).replace(/[.!?]+$/, '').trim() : '';
  const lead = hookLine
    ? `Sharing what we just shipped at ${brandName} — ${hookLine}.`
    : `Quick founder note on what we're building inside ${brandName}:`;

  let remaining = bodyLines.filter(
    (l) => !hookLine || l.toLowerCase().replace(/[.!?]+$/, '') !== hookLine.toLowerCase()
  );

  // Deduplicate an inline leading hook prefix on the first remaining line
  if (hookLine && remaining.length > 0) {
    const escapedHook = hookLine.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const prefixRe = new RegExp(`^${escapedHook}[.!?:—–-]*\\s*`, 'i');
    if (prefixRe.test(remaining[0])) {
      const stripped = remaining[0].replace(prefixRe, '').trim();
      if (stripped) {
        remaining[0] = stripped;
      } else {
        remaining = remaining.slice(1);
      }
    }
  }

  const keptLines = remaining.slice(0, 6);
  let core = '';
  const isBullet = (l) => /^[•\-*]\s/.test(l);
  for (let i = 0; i < keptLines.length; i += 1) {
    if (i === 0) {
      core = keptLines[i];
    } else if (isBullet(keptLines[i]) && isBullet(keptLines[i - 1])) {
      core += `\n${keptLines[i]}`;
    } else {
      core += `\n\n${keptLines[i]}`;
    }
  }

  const ctaLine = allowFirstComment
    ? 'Link in the comments below.'
    : buildLinkedinPlainDomainCta({ brandName, brandId, primaryWebUrl });
  const withDisclosure = appendAutopilotCaptionDisclosure(
    [lead, core, ctaLine].filter(Boolean).join('\n\n').trim(),
    { platform: 'linkedin' }
  );
  const combined = tags.length > 0
    ? `${withDisclosure}\n\n${tags.join(' ')}`
    : withDisclosure;
  return combined.slice(0, 2900);
}

export async function publishDirectLinkedIn({ brand, copy, media, env = process.env } = {}) {
  const routing = resolveBrandPlatformTargets({ platform: 'linkedin', brand, env });
  const personalToken =
    routing.tokenOverride ||
    (isValidSecret(env.LINKEDIN_PERSONAL_ACCESS_TOKEN) ? env.LINKEDIN_PERSONAL_ACCESS_TOKEN.trim() : null) ||
    (isValidSecret(env.LINKEDIN_ACCESS_TOKEN) ? env.LINKEDIN_ACCESS_TOKEN.trim() : null);
  const orgToken =
    routing.tokenOverride ||
    (isValidSecret(env.LINKEDIN_ORG_ACCESS_TOKEN) ? env.LINKEDIN_ORG_ACCESS_TOKEN.trim() : null) ||
    (isValidSecret(env.LINKEDIN_ACCESS_TOKEN) ? env.LINKEDIN_ACCESS_TOKEN.trim() : null);
  const primaryLookupToken = personalToken || orgToken;
  if (!isValidSecret(primaryLookupToken)) {
    return { platform: 'linkedin', provider: 'direct_linkedin_api', success: false, error: 'Missing LINKEDIN_ACCESS_TOKEN / LINKEDIN_ORG_ACCESS_TOKEN' };
  }

  try {
    const authors = await resolveLinkedinAuthorUrns(primaryLookupToken, env, routing);
    const baseCommentary = String(copy?.linkedinPost || copy?.shortPost || copy?.videoCaption || '').trim().slice(0, 2900);
    const imagePath = media?.cardPath && fs.existsSync(media.cardPath) ? media.cardPath : null;
    const imageBytes = imagePath ? fs.readFileSync(imagePath) : null;
    const imageMime = imagePath ? getMimeType(imagePath) : null;

    const accountResults = [];
    for (const author of authors) {
      const isPerson = author.startsWith('urn:li:person:');
      const authorToken = isPerson ? (personalToken || orgToken) : (orgToken || personalToken);
      if (!isValidSecret(authorToken)) {
        accountResults.push({
          accountId: author,
          accountType: isPerson ? 'person' : 'organization',
          success: false,
          postId: null,
          postUrl: null,
          mediaAttached: false,
          status: 0,
          error: isPerson
            ? 'Missing LINKEDIN_PERSONAL_ACCESS_TOKEN / LINKEDIN_ACCESS_TOKEN'
            : 'Missing LINKEDIN_ORG_ACCESS_TOKEN / LINKEDIN_ACCESS_TOKEN',
        });
        continue;
      }

      const liHeaders = {
        Authorization: `Bearer ${authorToken}`,
        'Content-Type': 'application/json',
        'LinkedIn-Version': getLinkedinApiVersion(env),
        'X-Restli-Protocol-Version': '2.0.0',
      };
      const accountType = isPerson ? 'person' : 'organization';
      const allowFirstComment = resolveLinkedinAllowFirstComment(accountType, env);
      const brandName = brand?.name || 'SentAIent';
      const brandId = brand?.id || 'sentaient';
      const primaryWebUrl = copy?.primaryWebUrl || brand?.webUrl || '';
      const rawCommentary =
        authors.length > 1 && isPerson
          ? buildPersonalLinkedInVariant(baseCommentary, { brand, copy, allowFirstComment })
          : baseCommentary;
      const commentary = appendAutopilotCaptionDisclosure(
        stripLinksForPlatform(rawCommentary, {
          platform: 'linkedin',
          brandName,
          brandId,
          allowFirstComment,
          primaryWebUrl,
        }),
        { platform: 'linkedin' }
      );

      let mediaUrn = null;
      if (imageBytes && imageMime) {
        try {
          const initRes = await fetch('https://api.linkedin.com/rest/images?action=initializeUpload', {
            method: 'POST',
            headers: liHeaders,
            body: JSON.stringify({ initializeUploadRequest: { owner: author } }),
          });
          if (initRes.ok) {
            const initData = await initRes.json().catch(() => null);
            const uploadUrl = initData?.value?.uploadUrl;
            const imageUrn = initData?.value?.image;
            if (uploadUrl && imageUrn) {
              const putRes = await fetch(uploadUrl, {
                method: 'PUT',
                headers: {
                  Authorization: `Bearer ${authorToken}`,
                  'Content-Type': imageMime,
                },
                body: imageBytes,
              });
              if (putRes.ok) {
                mediaUrn = imageUrn;
              }
            }
          }
        } catch {
          // Proceed cleanly without image if per-author upload fails
        }
      }

      const postBody = {
        author,
        commentary,
        visibility: 'PUBLIC',
        distribution: {
          feedDistribution: 'MAIN_FEED',
          targetEntities: [],
          thirdPartyDistributionChannels: [],
        },
        lifecycleState: 'PUBLISHED',
        isReshareDisabledByAuthor: false,
        ...(mediaUrn
          ? {
              content: {
                media: {
                  title: String(copy?.hook || brand?.name || 'SentAIent').slice(0, 120),
                  id: mediaUrn,
                },
              },
            }
          : {}),
      };

      const res = await fetch('https://api.linkedin.com/rest/posts', {
        method: 'POST',
        headers: liHeaders,
        body: JSON.stringify(postBody),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        accountResults.push({
          accountId: author,
          accountType: isPerson ? 'person' : 'organization',
          success: false,
          postId: null,
          postUrl: null,
          mediaAttached: Boolean(mediaUrn),
          status: res.status,
          error: `LinkedIn API HTTP ${res.status}: ${errText.slice(0, 300)}`,
        });
        continue;
      }

      const postId = res.headers.get('x-restli-id') || null;
      const postUrl = postId ? `https://www.linkedin.com/feed/update/${encodeURIComponent(postId)}/` : null;

      // Auto-post tracked UTM link as the first comment to avoid LinkedIn outbound-link reach throttling.
      // If LinkedIn denies comment permission (HTTP 403/401), cache it for 24h and immediately self-heal
      // the live post commentary via PARTIAL_UPDATE so it never leaves a broken "Link in the comments below." promise.
      let firstCommentPosted = false;
      let firstCommentStatus = null;
      let commentFallbackApplied = false;
      let partialUpdateStatus = null;
      let firstCommentSkippedReason = null;
      const liCommentText =
        copy?.firstComments?.linkedin ||
        buildFirstCommentText({
          brandName,
          trackingUrl: copy?.trackingUrls?.linkedin || primaryWebUrl || '',
          platform: 'linkedin',
        });
      if (!allowFirstComment) {
        firstCommentSkippedReason = 'cached_or_disabled_using_plain_domain';
        commentFallbackApplied = true;
      } else if (postId && liCommentText) {
        try {
          const cRes = await fetch(
            `https://api.linkedin.com/rest/socialActions/${encodeURIComponent(postId)}/comments`,
            {
              method: 'POST',
              headers: liHeaders,
              body: JSON.stringify({
                actor: author,
                object: postId,
                message: { text: liCommentText },
              }),
            }
          );
          firstCommentStatus = cRes.status;
          firstCommentPosted = cRes.ok;
          if (cRes.ok) {
            writeLinkedinCommentCapabilityCache(
              accountType,
              { canComment: true, status: cRes.status, checkedAt: new Date().toISOString() },
              env
            );
          } else {
            if (cRes.status === 401 || cRes.status === 403) {
              writeLinkedinCommentCapabilityCache(
                accountType,
                { canComment: false, status: cRes.status, checkedAt: new Date().toISOString() },
                env
              );
            }
            const fallbackCommentary = replaceLinkedinCommentPromiseWithDomain(commentary, {
              brandName,
              brandId,
              primaryWebUrl,
            });
            try {
              const patchRes = await fetch(
                `https://api.linkedin.com/rest/posts/${encodeURIComponent(postId)}`,
                {
                  method: 'POST',
                  headers: { ...liHeaders, 'X-RestLi-Method': 'PARTIAL_UPDATE' },
                  body: JSON.stringify({
                    patch: { $set: { commentary: fallbackCommentary } },
                  }),
                }
              );
              partialUpdateStatus = patchRes.status;
              commentFallbackApplied = patchRes.ok;
            } catch {
              commentFallbackApplied = false;
            }
          }
        } catch {
          firstCommentPosted = false;
        }
      }

      accountResults.push({
        accountId: author,
        accountType,
        success: true,
        postId,
        postUrl,
        mediaAttached: Boolean(mediaUrn),
        firstCommentPosted,
        firstCommentStatus,
        commentFallbackApplied,
        partialUpdateStatus,
        firstCommentSkippedReason,
        status: res.status,
      });
    }

    const succeeded = accountResults.filter((r) => r.success);
    const failed = accountResults.filter((r) => !r.success);
    if (succeeded.length === 0) {
      return {
        platform: 'linkedin',
        provider: 'direct_linkedin_api',
        success: false,
        error: failed.map((f) => `${f.accountId}: ${f.error}`).join(' | ') || 'LinkedIn publish failed',
        accountResults,
      };
    }

    const primary = succeeded[0];
    return {
      platform: 'linkedin',
      provider: 'direct_linkedin_api',
      success: true,
      postId: primary.postId,
      postUrl: primary.postUrl,
      accountResults,
      ...(failed.length > 0 ? { warnings: failed.map((f) => `${f.accountId}: ${f.error}`) } : {}),
      response: {
        author: primary.accountId,
        authorsAttempted: authors,
        succeededCount: succeeded.length,
        mediaAttached: Boolean(primary.mediaAttached),
        status: primary.status,
      },
    };
  } catch (err) {
    return { platform: 'linkedin', provider: 'direct_linkedin_api', success: false, error: err?.message || String(err) };
  }
}

async function resolveFacebookPageAccessToken(token, pageId) {
  try {
    const res = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${pageId}?fields=access_token&access_token=${encodeURIComponent(token)}`
    );
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (typeof data?.access_token === 'string' && data.access_token.trim()) {
        return data.access_token.trim();
      }
    }
  } catch {
    // Fall back to the provided token if it is already a direct Page Access Token
  }
  return token;
}

export async function publishDirectFacebook({ brand, copy, media, env = process.env } = {}) {
  const routing = resolveBrandPlatformTargets({ platform: 'facebook', brand, env });
  const token = routing.tokenOverride || getMetaToken(env);
  const pageIds = routing.targets;
  if (!token || pageIds.length === 0) {
    return { platform: 'facebook', provider: 'direct_meta_graph', success: false, error: 'Missing Meta Page token or FACEBOOK_PAGE_ID' };
  }

  const rawFbCaption = String(copy?.facebookPost || copy?.shortPost || copy?.videoCaption || '').trim();
  const caption = stripLinksForPlatform(rawFbCaption, {
    platform: 'facebook',
    brandName: brand?.name || 'SentAIent',
    brandId: brand?.id || 'sentaient',
  });
  const fbCommentText =
    copy?.firstComments?.facebook ||
    buildFirstCommentText({
      brandName: brand?.name || 'SentAIent',
      trackingUrl: copy?.trackingUrls?.facebook || copy?.primaryWebUrl || '',
      platform: 'facebook',
    });
  const hasCard = Boolean(media?.cardPath && fs.existsSync(media.cardPath));
  const hasVideo = Boolean(media?.videoPath && fs.existsSync(media.videoPath));
  const carouselFiles = (Array.isArray(media?.carouselPaths) ? media.carouselPaths : [])
    .filter((p) => p && fs.existsSync(p))
    .slice(0, 10);
  const isCarousel = media?.formatId === 'editorial_carousel' && carouselFiles.length >= 2;
  const isReelVideo = hasVideo && (!hasCard || media?.formatId === 'editorial_motion_reel' || media?.formatId === 'product_demo_reel' || media?.formatId === 'vertical_avatar_reel');
  const accountResults = [];

  for (const pageId of pageIds) {
    try {
      const pageToken = await resolveFacebookPageAccessToken(token, pageId);
      let res;
      let endpointType = 'feed';
      if (isCarousel) {
        endpointType = 'carousel_feed';
        const attached = [];
        for (const slidePath of carouselFiles) {
          const pfd = new FormData();
          pfd.append('access_token', pageToken);
          pfd.append('published', 'false');
          pfd.append('source', new Blob([fs.readFileSync(slidePath)], { type: getMimeType(slidePath) }), path.basename(slidePath));
          const pRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${pageId}/photos`, { method: 'POST', body: pfd });
          const pData = await pRes.json().catch(() => null);
          if (pRes.ok && pData?.id) {
            attached.push({ media_fbid: pData.id });
          }
        }
        if (attached.length === 0) {
          accountResults.push({
            accountId: pageId,
            success: false,
            postId: null,
            postUrl: null,
            error: 'Meta Graph FB carousel upload produced 0 media_fbid items.',
          });
          continue;
        }
        const feedFd = new FormData();
        feedFd.append('access_token', pageToken);
        feedFd.append('message', caption);
        attached.forEach((item, idx) => feedFd.append(`attached_media[${idx}]`, JSON.stringify(item)));
        res = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${pageId}/feed`, { method: 'POST', body: feedFd });
      } else if (isReelVideo) {
        endpointType = 'videos';
        const fd = new FormData();
        fd.append('access_token', pageToken);
        fd.append('description', caption);
        fd.append('source', new Blob([fs.readFileSync(media.videoPath)], { type: getMimeType(media.videoPath) }), path.basename(media.videoPath));
        res = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${pageId}/videos`, { method: 'POST', body: fd });
      } else if (hasCard) {
        endpointType = 'photos';
        const fd = new FormData();
        fd.append('access_token', pageToken);
        fd.append('caption', caption);
        fd.append('source', new Blob([fs.readFileSync(media.cardPath)], { type: getMimeType(media.cardPath) }), path.basename(media.cardPath));
        res = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${pageId}/photos`, { method: 'POST', body: fd });
      } else {
        const fd = new FormData();
        fd.append('access_token', pageToken);
        fd.append('message', caption);
        if (copy?.primaryWebUrl) fd.append('link', copy.primaryWebUrl);
        res = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${pageId}/feed`, { method: 'POST', body: fd });
      }

      const data = await res.json().catch(() => null);
      if (!res.ok || data?.error) {
        accountResults.push({
          accountId: pageId,
          success: false,
          postId: null,
          postUrl: null,
          error: `Meta Graph FB HTTP ${res.status}: ${data?.error?.message || JSON.stringify(data || {}).slice(0, 260)}`,
        });
        continue;
      }

      const postId = data?.post_id || data?.id || null;
      const postUrl = postId
        ? endpointType === 'videos'
          ? `https://www.facebook.com/reel/${postId}`
          : `https://www.facebook.com/${postId}`
        : null;

      // Auto-post tracked UTM link as the first comment to avoid Facebook outbound-link throttling
      let firstCommentPosted = false;
      let firstCommentId = null;
      if (postId && endpointType !== 'feed' && fbCommentText) {
        try {
          const cfd = new FormData();
          cfd.append('access_token', pageToken);
          cfd.append('message', fbCommentText);
          const cRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${postId}/comments`, {
            method: 'POST',
            body: cfd,
          });
          const cData = await cRes.json().catch(() => null);
          if (cRes.ok && cData?.id) {
            firstCommentPosted = true;
            firstCommentId = cData.id;
          }
        } catch {
          firstCommentPosted = false;
        }
      }

      accountResults.push({
        accountId: pageId,
        success: true,
        postId,
        postUrl,
        firstCommentPosted,
        firstCommentId,
        response: { pageId, endpointType, firstCommentPosted, raw: data },
      });
    } catch (err) {
      accountResults.push({
        accountId: pageId,
        success: false,
        postId: null,
        postUrl: null,
        error: err?.message || String(err),
      });
    }
  }

  const successes = accountResults.filter((r) => r.success);
  if (successes.length === 0) {
    return {
      platform: 'facebook',
      provider: 'direct_meta_graph',
      success: false,
      error: accountResults.map((r) => `[${r.accountId}] ${r.error}`).join('; '),
      ...(accountResults.length > 1 ? { accountResults } : {}),
    };
  }

  const primary = successes[0];
  return {
    platform: 'facebook',
    provider: 'direct_meta_graph',
    success: true,
    postId: primary.postId,
    postUrl: primary.postUrl,
    response: primary.response,
    ...(accountResults.length > 1 ? { accountResults } : {}),
  };
}

async function resolveInstagramBusinessId(token, env) {
  const fbPageId = String(env.FACEBOOK_PAGE_ID || env.UPLOAD_POST_FACEBOOK_PAGE_ID || DEFAULT_FACEBOOK_PAGE_ID).trim();
  const configured = String(env.INSTAGRAM_ACCOUNT_ID || env.IG_USER_ID || '').trim();
  if (configured && !PLACEHOLDER_RE.test(configured) && configured !== fbPageId) {
    return configured;
  }
  try {
    const res = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${fbPageId}?fields=instagram_business_account&access_token=${encodeURIComponent(token)}`
    );
    if (res.ok) {
      const data = await res.json().catch(() => null);
      const resolved = data?.instagram_business_account?.id;
      if (resolved) return String(resolved).trim();
    }
  } catch {
    // Fall through to configured value
  }
  return configured && !PLACEHOLDER_RE.test(configured) ? configured : null;
}

export async function publishDirectInstagram({ brand, copy, media, runId, env = process.env } = {}) {
  const routing = resolveBrandPlatformTargets({
    platform: 'instagram',
    brand,
    env,
    contentScore: media?.contentScore ?? null,
    qaScore: media?.qaScore ?? null,
  });
  const token = routing.tokenOverride || getInstagramToken(env);
  if (!token) {
    return { platform: 'instagram', provider: 'direct_meta_graph', success: false, error: 'Missing Meta token for Instagram' };
  }

  let igIds = routing.targets.filter((id) => id && !PLACEHOLDER_RE.test(id));
  if (igIds.length === 0) {
    const resolved = await resolveInstagramBusinessId(token, env);
    if (resolved) igIds = [resolved];
  } else if (igIds.length === 1) {
    const fbPageId = String(env.FACEBOOK_PAGE_ID || env.UPLOAD_POST_FACEBOOK_PAGE_ID || DEFAULT_FACEBOOK_PAGE_ID).trim();
    if (igIds[0] === fbPageId) {
      const resolved = await resolveInstagramBusinessId(token, env);
      if (resolved) igIds = [resolved];
    }
  }

  if (igIds.length === 0) {
    return { platform: 'instagram', provider: 'direct_meta_graph', success: false, error: 'Missing or unresolvable INSTAGRAM_ACCOUNT_ID' };
  }

  const carouselFiles = (Array.isArray(media?.carouselPaths) ? media.carouselPaths : [])
    .filter((p) => p && fs.existsSync(p))
    .slice(0, 10);
  const isCarousel = media?.formatId === 'editorial_carousel' && carouselFiles.length >= 2;
  const isVideo = Boolean(
    !isCarousel &&
    media?.videoPath &&
    fs.existsSync(media.videoPath) &&
    (!media?.cardPath || media?.formatId === 'vertical_avatar_reel' || media?.formatId === 'editorial_motion_reel' || media?.formatId === 'product_demo_reel')
  );
  const caption = stripLinksForPlatform(
    String(copy?.videoCaption || copy?.shortPost || '').trim(),
    {
      platform: 'instagram',
      brandName: brand?.name || 'SentAIent',
      brandId: brand?.id || 'sentaient',
    }
  ).slice(0, 2200);
  const accountResults = [];

  const validPlacementSet = new Set(['post', 'story', 'reel']);
  const requestedPlacementsRaw = Array.isArray(media?.instagramPlacements)
    ? media.instagramPlacements
    : [];
  const requestedPlacementsOrdered = ['post', 'reel', 'story'].filter((p) =>
    requestedPlacementsRaw.map((x) => String(x || '').trim().toLowerCase()).filter((x) => validPlacementSet.has(x)).includes(p)
  );
  const useMultiPlacement = requestedPlacementsOrdered.length > 0;

  if (useMultiPlacement) {
    const hasPost = requestedPlacementsOrdered.includes('post');
    const hasReel = requestedPlacementsOrdered.includes('reel');
    const hasStory = requestedPlacementsOrdered.includes('story');
    const wantVideoStory = String(media?.instagramStoryFormat || 'image').toLowerCase() === 'video';
    const hasCardFile = Boolean(media?.cardPath && fs.existsSync(media.cardPath));
    const hasVideoFile = Boolean(media?.videoPath && fs.existsSync(media.videoPath));
    const hasStoryFile = Boolean(media?.storyPath && fs.existsSync(media.storyPath));

    const pollVideoContainer = async (containerId) => {
      for (let i = 0; i < 12; i += 1) {
        await new Promise((r) => setTimeout(r, 5000));
        const pollRes = await fetch(
          `https://graph.facebook.com/${META_GRAPH_VERSION}/${containerId}?fields=status_code&access_token=${encodeURIComponent(token)}`
        );
        const pollData = await pollRes.json().catch(() => null);
        if (pollData?.status_code === 'FINISHED') return true;
        if (pollData?.status_code === 'ERROR') return false;
      }
      return true;
    };

    const publishContainerWithRetry = async (igId, containerId) => {
      const pubParams = new URLSearchParams({ access_token: token, creation_id: containerId });
      let pubRes = null;
      let pubData = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        pubRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media_publish`, {
          method: 'POST',
          body: pubParams,
        });
        pubData = await pubRes.json().catch(() => null);
        if (pubRes.ok && pubData?.id) break;
        const msg = String(pubData?.error?.message || '');
        if (!/media id is not available|not ready/i.test(msg) || attempt === 2) break;
        await new Promise((r) => setTimeout(r, 2500));
      }
      if (!pubRes?.ok || !pubData?.id) {
        return {
          ok: false,
          error: `IG publish HTTP ${pubRes?.status || 0}: ${pubData?.error?.message || JSON.stringify(pubData || {}).slice(0, 260)}`,
        };
      }
      const postId = pubData.id;
      let postUrl = null;
      try {
        const linkRes = await fetch(
          `https://graph.facebook.com/${META_GRAPH_VERSION}/${postId}?fields=permalink&access_token=${encodeURIComponent(token)}`
        );
        const linkData = await linkRes.json().catch(() => null);
        if (linkData?.permalink) postUrl = linkData.permalink;
      } catch {
        // Non-fatal permalink lookup
      }
      return { ok: true, postId, postUrl, raw: pubData };
    };

    // Upload each needed asset ONCE and reuse across all IG accounts
    let hostedFeedCarousel = [];
    let hostedFeedImage = null;
    let hostedReelVideo = null;
    let hostedReelCover = null;
    let hostedStoryImage = null;
    let hostedStoryVideo = null;
    let tempStoryJpg = null;

    // Order hub account first when present so hub gets primary Reel discovery and app account gets distinct 4:5 Post/Carousel
    const HUB_IG_SET = new Set(['17841467094169108', '17841466889608731']);
    const allowMapPre = media?.allowedInstagramAccountPlacements && typeof media.allowedInstagramAccountPlacements === 'object'
      ? media.allowedInstagramAccountPlacements
      : null;
    const eligibleIgIds = igIds
      .filter((id) => !allowMapPre || (Array.isArray(allowMapPre[id]) && allowMapPre[id].length > 0))
      .sort((a, b) => (HUB_IG_SET.has(a) ? -1 : 0) - (HUB_IG_SET.has(b) ? -1 : 0));

    const multiAccountPlan = resolveMultiAccountIgPlacements({
      accountIds: eligibleIgIds,
      requestedPlacements: requestedPlacementsOrdered,
      formatId: media?.formatId,
      hasCarousel: carouselFiles.length >= 2,
      hasCard: hasCardFile,
      hasVideo: hasVideoFile,
      hasStory: hasStoryFile,
      allowSimultaneousPostAndReel: Boolean(media?.allowSimultaneousPostAndReel),
      allowIdenticalPixelCrosspost: Boolean(media?.allowIdenticalPixelCrosspost),
    });
    // Intersect each account's plan with safe-ceiling allowances
    if (allowMapPre) {
      for (const id of eligibleIgIds) {
        multiAccountPlan[id] = (multiAccountPlan[id] || []).filter((p) => allowMapPre[id].includes(p));
      }
    }
    const needPostUpload = Object.values(multiAccountPlan).some((arr) => arr.includes('post'));
    const needReelUpload = Object.values(multiAccountPlan).some((arr) => arr.includes('reel'));
    const needStoryUpload = Object.values(multiAccountPlan).some((arr) => arr.includes('story'));

    try {
      if (needPostUpload) {
        if (carouselFiles.length >= 2) {
          for (let i = 0; i < carouselFiles.length; i += 1) {
            const up = await uploadMediaToPublicUrl({ filePath: carouselFiles[i], runId: `${runId || 'ig'}_s${i + 1}`, env });
            if (up.ok && up.url) hostedFeedCarousel.push(up);
          }
        }
        if (hostedFeedCarousel.length < 2 && hasCardFile) {
          const up = await uploadMediaToPublicUrl({ filePath: media.cardPath, runId: `${runId || 'ig'}_post`, env });
          if (up.ok && up.url) hostedFeedImage = up;
        }
      }

      if (needReelUpload && hasVideoFile) {
        const up = await uploadMediaToPublicUrl({ filePath: media.videoPath, runId: `${runId || 'ig'}_reel`, env });
        if (up.ok && up.url) hostedReelVideo = up;
        if (hasCardFile) {
          const cov = await uploadMediaToPublicUrl({ filePath: media.cardPath, runId: `${runId || 'ig'}_cover`, env });
          if (cov.ok && cov.url) hostedReelCover = cov;
        }
      }

      if (needStoryUpload) {
        if (wantVideoStory && hasVideoFile) {
          hostedStoryVideo =
            hostedReelVideo ||
            (await (async () => {
              const up = await uploadMediaToPublicUrl({ filePath: media.videoPath, runId: `${runId || 'ig'}_story_vid`, env });
              return up.ok && up.url ? up : null;
            })());
        } else {
          let storyFileToUpload = hasStoryFile ? media.storyPath : hasCardFile ? media.cardPath : null;
          if (storyFileToUpload && /\.png$/i.test(storyFileToUpload)) {
            tempStoryJpg = path.join(os.tmpdir(), `ig_story_${runId || Date.now()}.jpg`);
            await sharp(storyFileToUpload)
              .resize(1080, 1920, { fit: 'cover', position: 'center' })
              .withXmp(buildAiProvenanceXmp({ brandName: brand?.name || 'SentAIent' }))
              .jpeg({ quality: 92, mozjpeg: true })
              .toFile(tempStoryJpg);
            storyFileToUpload = tempStoryJpg;
          }
          if (storyFileToUpload && fs.existsSync(storyFileToUpload)) {
            const up = await uploadMediaToPublicUrl({ filePath: storyFileToUpload, runId: `${runId || 'ig'}_story`, env });
            if (up.ok && up.url) hostedStoryImage = up;
          }
        }
      }

      for (let accountIndex = 0; accountIndex < eligibleIgIds.length; accountIndex += 1) {
        const igId = eligibleIgIds[accountIndex];
        const placementsForAccount = multiAccountPlan[igId] || [];
        if (placementsForAccount.length === 0) continue;

        // Stagger multi-account publishes to avoid simultaneous duplicate bursts under one Business Manager
        if (accountIndex > 0 && Number(media?.crosspostStaggerMs || 0) > 0) {
          await new Promise((r) => setTimeout(r, Math.min(60000, Number(media.crosspostStaggerMs))));
        }

        const isHubAccount = HUB_IG_SET.has(igId);
        const accountCaption = buildDifferentiatedInstagramCaption({
          baseCaption: caption,
          brand,
          accountId: igId,
          accountIndex,
          isHub: isHubAccount,
          hubHandle:
            igId === '17841467094169108'
              ? '@sentaient.ai'
              : igId === '17841466889608731'
              ? '@sentaient.sai'
              : '',
        });
        const accountHasPost = placementsForAccount.includes('post');

        for (const placement of placementsForAccount) {
          try {
            if (placement === 'post') {
              let containerId = null;
              let mediaKind = 'IMAGE';
              if (hostedFeedCarousel.length >= 2) {
                mediaKind = 'CAROUSEL';
                const childIds = [];
                for (let i = 0; i < hostedFeedCarousel.length; i += 1) {
                  const slideParams = new URLSearchParams({
                    access_token: token,
                    image_url: hostedFeedCarousel[i].url,
                    is_carousel_item: 'true',
                  });
                  const childRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media`, {
                    method: 'POST',
                    body: slideParams,
                  });
                  const childData = await childRes.json().catch(() => null);
                  if (!childRes.ok || !childData?.id) {
                    throw new Error(`IG carousel item ${i + 1} HTTP ${childRes.status}: ${childData?.error?.message || JSON.stringify(childData || {}).slice(0, 220)}`);
                  }
                  childIds.push(childData.id);
                }
                const parentParams = new URLSearchParams({
                  access_token: token,
                  media_type: 'CAROUSEL',
                  children: childIds.join(','),
                  caption: accountCaption,
                });
                const parentRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media`, {
                  method: 'POST',
                  body: parentParams,
                });
                const parentData = await parentRes.json().catch(() => null);
                if (!parentRes.ok || !parentData?.id) {
                  accountResults.push({
                    accountId: igId,
                    placement: 'post',
                    success: false,
                    postId: null,
                    postUrl: null,
                    error: `IG carousel container HTTP ${parentRes.status}: ${parentData?.error?.message || JSON.stringify(parentData || {}).slice(0, 260)}`,
                  });
                  continue;
                }
                containerId = parentData.id;
              } else if (hostedFeedImage?.url) {
                const params = new URLSearchParams({
                  access_token: token,
                  caption: accountCaption,
                  image_url: hostedFeedImage.url,
                });
                const createRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media`, {
                  method: 'POST',
                  body: params,
                });
                const createData = await createRes.json().catch(() => null);
                if (!createRes.ok || !createData?.id) {
                  accountResults.push({
                    accountId: igId,
                    placement: 'post',
                    success: false,
                    postId: null,
                    postUrl: null,
                    error: `IG post container HTTP ${createRes.status}: ${createData?.error?.message || JSON.stringify(createData || {}).slice(0, 260)}`,
                  });
                  continue;
                }
                containerId = createData.id;
              } else {
                accountResults.push({
                  accountId: igId,
                  placement: 'post',
                  success: false,
                  postId: null,
                  postUrl: null,
                  error: 'No image or carousel media available for Instagram Feed post.',
                });
                continue;
              }

              const pub = await publishContainerWithRetry(igId, containerId);
              if (!pub.ok) {
                accountResults.push({ accountId: igId, placement: 'post', success: false, postId: null, postUrl: null, error: pub.error });
                continue;
              }
              accountResults.push({
                accountId: igId,
                placement: 'post',
                success: true,
                postId: pub.postId,
                postUrl: pub.postUrl,
                response: {
                  igId,
                  placement: 'post',
                  mediaKind,
                  slideCount: mediaKind === 'CAROUSEL' ? hostedFeedCarousel.length : 1,
                  hostedVia: mediaKind === 'CAROUSEL' ? hostedFeedCarousel[0]?.provider : hostedFeedImage?.provider,
                  raw: pub.raw,
                },
              });
            } else if (placement === 'reel') {
              if (!hostedReelVideo?.url) {
                accountResults.push({
                  accountId: igId,
                  placement: 'reel',
                  success: false,
                  postId: null,
                  postUrl: null,
                  error: 'No video file available for Instagram Reel placement.',
                });
                continue;
              }
              const reelFeedMode = String(media?.reelShareToFeedMode || 'auto_clean_grid').toLowerCase();
              const shareToFeed =
                reelFeedMode === 'always_share'
                  ? true
                  : reelFeedMode === 'reels_tab_only'
                  ? false
                  : !accountHasPost;
              const useTrialReel = Boolean(media?.useTrialReel);
              const trialGradStrategy =
                String(media?.trialGraduationStrategy || 'SS_PERFORMANCE').toUpperCase() === 'MANUAL'
                  ? 'MANUAL'
                  : 'SS_PERFORMANCE';
              const params = new URLSearchParams({
                access_token: token,
                media_type: 'REELS',
                video_url: hostedReelVideo.url,
                caption: accountCaption,
              });
              if (useTrialReel) {
                params.set('trial_params', JSON.stringify({ graduation_strategy: trialGradStrategy }));
              } else {
                params.set('share_to_feed', shareToFeed ? 'true' : 'false');
              }
              if (hostedReelCover?.url) params.set('cover_url', hostedReelCover.url);
              let createRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media`, {
                method: 'POST',
                body: params,
              });
              let createData = await createRes.json().catch(() => null);
              let publishedAsTrial = useTrialReel;
              if (
                useTrialReel &&
                (!createRes.ok || !createData?.id) &&
                /trial|follower|eligib|graduation|unsupported|parameter|permission|not authorized/i.test(String(createData?.error?.message || ''))
              ) {
                console.warn(`[IG TrialReel] Account ${igId} not eligible for Trial Reels — retrying cleanly as standard Reel.`);
                params.delete('trial_params');
                params.set('share_to_feed', shareToFeed ? 'true' : 'false');
                publishedAsTrial = false;
                createRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media`, {
                  method: 'POST',
                  body: params,
                });
                createData = await createRes.json().catch(() => null);
              }
              if (!createRes.ok || !createData?.id) {
                accountResults.push({
                  accountId: igId,
                  placement: 'reel',
                  isTrialReel: publishedAsTrial,
                  trialGraduationStrategy: publishedAsTrial ? trialGradStrategy : null,
                  success: false,
                  postId: null,
                  postUrl: null,
                  error: `IG reel container HTTP ${createRes.status}: ${createData?.error?.message || JSON.stringify(createData || {}).slice(0, 260)}`,
                });
                continue;
              }
              const ready = await pollVideoContainer(createData.id);
              if (!ready) {
                accountResults.push({
                  accountId: igId,
                  placement: 'reel',
                  isTrialReel: publishedAsTrial,
                  trialGraduationStrategy: publishedAsTrial ? trialGradStrategy : null,
                  success: false,
                  postId: null,
                  postUrl: null,
                  error: 'Instagram Reel video container processing failed.',
                });
                continue;
              }
              const pub = await publishContainerWithRetry(igId, createData.id);
              if (!pub.ok) {
                accountResults.push({
                  accountId: igId,
                  placement: 'reel',
                  isTrialReel: publishedAsTrial,
                  trialGraduationStrategy: publishedAsTrial ? trialGradStrategy : null,
                  success: false,
                  postId: null,
                  postUrl: null,
                  error: pub.error,
                });
                continue;
              }
              accountResults.push({
                accountId: igId,
                placement: 'reel',
                isTrialReel: publishedAsTrial,
                trialGraduationStrategy: publishedAsTrial ? trialGradStrategy : null,
                success: true,
                postId: pub.postId,
                postUrl: pub.postUrl,
                response: {
                  igId,
                  placement: 'reel',
                  mediaKind: 'REELS',
                  isTrialReel: publishedAsTrial,
                  trialGraduationStrategy: publishedAsTrial ? trialGradStrategy : null,
                  shareToFeed: publishedAsTrial ? false : shareToFeed,
                  coverAttached: Boolean(hostedReelCover?.url),
                  hostedVia: hostedReelVideo.provider,
                  raw: pub.raw,
                },
              });
            } else if (placement === 'story') {
              const storyUrl = hostedStoryVideo?.url || hostedStoryImage?.url || null;
              const isVideoStory = Boolean(hostedStoryVideo?.url);
              if (!storyUrl) {
                accountResults.push({
                  accountId: igId,
                  placement: 'story',
                  success: false,
                  postId: null,
                  postUrl: null,
                  error: 'No 9:16 image or video available for Instagram Story placement.',
                });
                continue;
              }
              // Meta Graph API STORIES must NOT include a `caption` parameter
              const params = new URLSearchParams({
                access_token: token,
                media_type: 'STORIES',
              });
              if (isVideoStory) {
                params.set('video_url', storyUrl);
              } else {
                params.set('image_url', storyUrl);
              }
              const createRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media`, {
                method: 'POST',
                body: params,
              });
              const createData = await createRes.json().catch(() => null);
              if (!createRes.ok || !createData?.id) {
                accountResults.push({
                  accountId: igId,
                  placement: 'story',
                  success: false,
                  postId: null,
                  postUrl: null,
                  error: `IG story container HTTP ${createRes.status}: ${createData?.error?.message || JSON.stringify(createData || {}).slice(0, 260)}`,
                });
                continue;
              }
              if (isVideoStory) {
                const ready = await pollVideoContainer(createData.id);
                if (!ready) {
                  accountResults.push({
                    accountId: igId,
                    placement: 'story',
                    success: false,
                    postId: null,
                    postUrl: null,
                    error: 'Instagram Story video container processing failed.',
                  });
                  continue;
                }
              }
              const pub = await publishContainerWithRetry(igId, createData.id);
              if (!pub.ok) {
                accountResults.push({ accountId: igId, placement: 'story', success: false, postId: null, postUrl: null, error: pub.error });
                continue;
              }
              accountResults.push({
                accountId: igId,
                placement: 'story',
                success: true,
                postId: pub.postId,
                postUrl: pub.postUrl,
                response: {
                  igId,
                  placement: 'story',
                  mediaKind: 'STORIES',
                  storyMediaType: isVideoStory ? 'VIDEO' : 'IMAGE',
                  hostedVia: isVideoStory ? hostedStoryVideo.provider : hostedStoryImage.provider,
                  raw: pub.raw,
                },
              });
            }
          } catch (err) {
            accountResults.push({
              accountId: igId,
              placement,
              success: false,
              postId: null,
              postUrl: null,
              error: err?.message || String(err),
            });
          }
        }
      }
    } finally {
      if (tempStoryJpg) {
        try {
          if (fs.existsSync(tempStoryJpg)) fs.unlinkSync(tempStoryJpg);
        } catch {
          // Non-fatal cleanup
        }
      }
    }

    const successes = accountResults.filter((r) => r.success);
    const placementsPublished = Array.from(new Set(successes.map((r) => r.placement).filter(Boolean)));
    if (successes.length === 0) {
      return {
        platform: 'instagram',
        provider: 'direct_meta_graph',
        success: false,
        placementsRequested: requestedPlacementsOrdered,
        placementsPublished: [],
        error: accountResults.map((r) => `[${r.accountId}:${r.placement}] ${r.error}`).join('; '),
        accountResults,
      };
    }

    const primary = successes[0];
    return {
      platform: 'instagram',
      provider: 'direct_meta_graph',
      success: true,
      postId: primary.postId,
      postUrl: primary.postUrl,
      placementsRequested: requestedPlacementsOrdered,
      placementsPublished,
      response: primary.response,
      accountResults,
    };
  }

  let hosted = null;
  let hostedCover = null;
  let hostedCarouselUrls = [];

  if (isCarousel) {
    for (let i = 0; i < carouselFiles.length; i += 1) {
      const up = await uploadMediaToPublicUrl({ filePath: carouselFiles[i], runId: `${runId || 'ig'}_s${i + 1}`, env });
      if (!up.ok || !up.url) {
        return {
          platform: 'instagram',
          provider: 'direct_meta_graph',
          success: false,
          error: up.error || `Failed to upload carousel slide ${i + 1} to public URL.`,
        };
      }
      hostedCarouselUrls.push(up);
    }
  } else {
    const filePath = isVideo ? media.videoPath : media?.cardPath;
    if (!filePath || !fs.existsSync(filePath)) {
      return { platform: 'instagram', provider: 'direct_meta_graph', success: false, error: 'No media file available for Instagram post.' };
    }
    // Upload media ONCE and reuse the same public URL across all target IG accounts
    hosted = await uploadMediaToPublicUrl({ filePath, runId, env });
    if (!hosted.ok || !hosted.url) {
      return {
        platform: 'instagram',
        provider: 'direct_meta_graph',
        success: false,
        error: hosted.error || 'Failed to upload Instagram media to public URL.',
      };
    }
    if (isVideo && media?.cardPath && fs.existsSync(media.cardPath)) {
      const cov = await uploadMediaToPublicUrl({ filePath: media.cardPath, runId: `${runId || 'ig'}_cover`, env });
      if (cov.ok && cov.url) hostedCover = cov;
    }
  }

  for (const igId of igIds) {
    try {
      let containerId = null;
      let processingFailed = false;

      if (isCarousel) {
        const childIds = [];
        for (let i = 0; i < hostedCarouselUrls.length; i += 1) {
          const slideParams = new URLSearchParams({
            access_token: token,
            image_url: hostedCarouselUrls[i].url,
            is_carousel_item: 'true',
          });
          const childRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media`, {
            method: 'POST',
            body: slideParams,
          });
          const childData = await childRes.json().catch(() => null);
          if (!childRes.ok || !childData?.id) {
            throw new Error(`IG carousel item ${i + 1} HTTP ${childRes.status}: ${childData?.error?.message || JSON.stringify(childData || {}).slice(0, 220)}`);
          }
          childIds.push(childData.id);
        }
        const parentParams = new URLSearchParams({
          access_token: token,
          media_type: 'CAROUSEL',
          children: childIds.join(','),
          caption,
        });
        const parentRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media`, {
          method: 'POST',
          body: parentParams,
        });
        const parentData = await parentRes.json().catch(() => null);
        if (!parentRes.ok || !parentData?.id) {
          accountResults.push({
            accountId: igId,
            success: false,
            postId: null,
            postUrl: null,
            error: `IG carousel container HTTP ${parentRes.status}: ${parentData?.error?.message || JSON.stringify(parentData || {}).slice(0, 260)}`,
          });
          continue;
        }
        containerId = parentData.id;
      } else {
        const params = new URLSearchParams({ access_token: token, caption });
        if (isVideo) {
          params.set('media_type', 'REELS');
          params.set('video_url', hosted.url);
          if (hostedCover?.url) params.set('cover_url', hostedCover.url);
        } else {
          params.set('image_url', hosted.url);
        }

        const createRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media`, {
          method: 'POST',
          body: params,
        });
        const createData = await createRes.json().catch(() => null);
        if (!createRes.ok || !createData?.id) {
          accountResults.push({
            accountId: igId,
            success: false,
            postId: null,
            postUrl: null,
            error: `IG container HTTP ${createRes.status}: ${createData?.error?.message || JSON.stringify(createData || {}).slice(0, 260)}`,
          });
          continue;
        }
        containerId = createData.id;

        if (isVideo) {
          for (let i = 0; i < 12; i += 1) {
            await new Promise((r) => setTimeout(r, 5000));
            const pollRes = await fetch(
              `https://graph.facebook.com/${META_GRAPH_VERSION}/${containerId}?fields=status_code&access_token=${encodeURIComponent(token)}`
            );
            const pollData = await pollRes.json().catch(() => null);
            if (pollData?.status_code === 'FINISHED') break;
            if (pollData?.status_code === 'ERROR') {
              processingFailed = true;
              break;
            }
          }
        }
      }

      if (processingFailed) {
        accountResults.push({
          accountId: igId,
          success: false,
          postId: null,
          postUrl: null,
          error: 'Instagram video container processing failed.',
        });
        continue;
      }

      const pubParams = new URLSearchParams({ access_token: token, creation_id: containerId });
      let pubRes = null;
      let pubData = null;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        pubRes = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${igId}/media_publish`, {
          method: 'POST',
          body: pubParams,
        });
        pubData = await pubRes.json().catch(() => null);
        if (pubRes.ok && pubData?.id) break;
        const msg = String(pubData?.error?.message || '');
        if (!/media id is not available|not ready/i.test(msg) || attempt === 2) break;
        await new Promise((r) => setTimeout(r, 2500));
      }
      if (!pubRes?.ok || !pubData?.id) {
        accountResults.push({
          accountId: igId,
          success: false,
          postId: null,
          postUrl: null,
          error: `IG publish HTTP ${pubRes?.status || 0}: ${pubData?.error?.message || JSON.stringify(pubData || {}).slice(0, 260)}`,
        });
        continue;
      }

      const postId = pubData.id;
      let postUrl = null;
      try {
        const linkRes = await fetch(
          `https://graph.facebook.com/${META_GRAPH_VERSION}/${postId}?fields=permalink&access_token=${encodeURIComponent(token)}`
        );
        const linkData = await linkRes.json().catch(() => null);
        if (linkData?.permalink) postUrl = linkData.permalink;
      } catch {
        // Non-fatal permalink lookup
      }

      accountResults.push({
        accountId: igId,
        success: true,
        postId,
        postUrl,
        response: {
          igId,
          mediaKind: isCarousel ? 'CAROUSEL' : (isVideo ? 'REELS' : 'IMAGE'),
          slideCount: isCarousel ? hostedCarouselUrls.length : 1,
          coverAttached: Boolean(hostedCover?.url),
          hostedVia: isCarousel ? hostedCarouselUrls[0]?.provider : hosted?.provider,
          raw: pubData,
        },
      });
    } catch (err) {
      accountResults.push({
        accountId: igId,
        success: false,
        postId: null,
        postUrl: null,
        error: err?.message || String(err),
      });
    }
  }

  const successes = accountResults.filter((r) => r.success);
  if (successes.length === 0) {
    return {
      platform: 'instagram',
      provider: 'direct_meta_graph',
      success: false,
      error: accountResults.map((r) => `[${r.accountId}] ${r.error}`).join('; '),
      ...(accountResults.length > 1 ? { accountResults } : {}),
    };
  }

  const primary = successes[0];
  return {
    platform: 'instagram',
    provider: 'direct_meta_graph',
    success: true,
    postId: primary.postId,
    postUrl: primary.postUrl,
    response: primary.response,
    ...(accountResults.length > 1 ? { accountResults } : {}),
  };
}

function buildBlueskyFacets(text) {
  const facets = [];
  const encoder = new TextEncoder();
  const urlRe = /https?:\/\/[^\s)]+/g;
  let match;
  while ((match = urlRe.exec(text)) !== null) {
    const uri = match[0];
    const byteStart = encoder.encode(text.slice(0, match.index)).length;
    const byteEnd = byteStart + encoder.encode(uri).length;
    facets.push({
      index: { byteStart, byteEnd },
      features: [{ $type: 'app.bsky.richtext.facet#link', uri }],
    });
  }
  return facets;
}

export async function publishDirectBluesky({ brand, copy, media, env = process.env } = {}) {
  const identifier = String(env.BLUESKY_HANDLE || '').trim();
  const password = String(env.BLUESKY_APP_PASSWORD || '').trim();
  if (!identifier || !isValidSecret(password)) {
    return { platform: 'bluesky', provider: 'direct_atproto', success: false, error: 'Missing BLUESKY_HANDLE or BLUESKY_APP_PASSWORD' };
  }

  try {
    const sessionRes = await fetch('https://bsky.social/xrpc/com.atproto.server.createSession', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    const session = await sessionRes.json().catch(() => null);
    if (!sessionRes.ok || !session?.accessJwt || !session?.did) {
      return { platform: 'bluesky', provider: 'direct_atproto', success: false, error: `Bluesky auth HTTP ${sessionRes.status}` };
    }

    const postText = String(copy?.shortPost || copy?.xPost || '').trim().slice(0, 295);
    const record = {
      $type: 'app.bsky.feed.post',
      text: postText,
      facets: buildBlueskyFacets(postText),
      createdAt: new Date().toISOString(),
    };

    if (media?.cardPath && fs.existsSync(media.cardPath)) {
      const uploadRes = await fetch('https://bsky.social/xrpc/com.atproto.repo.uploadBlob', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.accessJwt}`,
          'Content-Type': getMimeType(media.cardPath),
        },
        body: fs.readFileSync(media.cardPath),
      });
      const uploadData = await uploadRes.json().catch(() => null);
      if (uploadRes.ok && uploadData?.blob) {
        record.embed = {
          $type: 'app.bsky.embed.images',
          images: [{ alt: `${brand?.name || 'SentAIent'} — ${copy?.hook || ''}`.slice(0, 240), image: uploadData.blob }],
        };
      }
    }

    const recRes = await fetch('https://bsky.social/xrpc/com.atproto.repo.createRecord', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.accessJwt}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        repo: session.did,
        collection: 'app.bsky.feed.post',
        record,
      }),
    });
    const recData = await recRes.json().catch(() => null);
    if (!recRes.ok || !recData?.uri) {
      return { platform: 'bluesky', provider: 'direct_atproto', success: false, error: `Bluesky post HTTP ${recRes.status}` };
    }

    const rkey = String(recData.uri).split('/').pop();
    const postUrl = rkey ? `https://bsky.app/profile/${identifier}/post/${rkey}` : null;
    return { platform: 'bluesky', provider: 'direct_atproto', success: true, postId: recData.uri, postUrl, response: recData };
  } catch (err) {
    return { platform: 'bluesky', provider: 'direct_atproto', success: false, error: err?.message || String(err) };
  }
}

export async function publishDirectYouTube({ brand, copy, media, env = process.env } = {}) {
  const videoPath = media?.videoPath && fs.existsSync(media.videoPath) ? media.videoPath : null;
  if (!videoPath) {
    return { platform: 'youtube', provider: 'direct_youtube_api', success: false, skipped: true, reason: 'Photo-only post; skipping YouTube video upload.' };
  }
  if (!isValidSecret(env.YOUTUBE_CLIENT_ID) || !isValidSecret(env.YOUTUBE_CLIENT_SECRET) || !isValidSecret(env.YOUTUBE_REFRESH_TOKEN)) {
    return { platform: 'youtube', provider: 'direct_youtube_api', success: false, error: 'Missing YouTube OAuth credentials.' };
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: env.YOUTUBE_CLIENT_ID.trim(),
        client_secret: env.YOUTUBE_CLIENT_SECRET.trim(),
        refresh_token: env.YOUTUBE_REFRESH_TOKEN.trim(),
        grant_type: 'refresh_token',
      }),
    });
    const tokenData = await tokenRes.json().catch(() => null);
    if (!tokenRes.ok || !tokenData?.access_token) {
      return { platform: 'youtube', provider: 'direct_youtube_api', success: false, error: `YouTube OAuth refresh HTTP ${tokenRes.status}` };
    }

    const bytes = fs.readFileSync(videoPath);
    const initRes = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(bytes.length),
        'X-Upload-Content-Type': getMimeType(videoPath),
      },
      body: JSON.stringify({
        snippet: {
          title: String(copy?.youtubeTitle || `${copy?.hook || brand?.name || 'SentAIent'} #shorts`).slice(0, 98),
          description: String(copy?.videoCaption || copy?.shortPost || '').slice(0, 4800),
          categoryId: '28',
        },
        status: { privacyStatus: 'public', selfDeclaredMadeForKids: false, containsSyntheticMedia: true },
      }),
    });

    const uploadUrl = initRes.headers.get('location');
    if (!initRes.ok || !uploadUrl) {
      return { platform: 'youtube', provider: 'direct_youtube_api', success: false, error: `YouTube init HTTP ${initRes.status}` };
    }

    const putRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': getMimeType(videoPath) },
      body: bytes,
    });
    const putData = await putRes.json().catch(() => null);
    if (!putRes.ok || !putData?.id) {
      return { platform: 'youtube', provider: 'direct_youtube_api', success: false, error: `YouTube upload HTTP ${putRes.status}` };
    }

    return {
      platform: 'youtube',
      provider: 'direct_youtube_api',
      success: true,
      postId: putData.id,
      postUrl: `https://www.youtube.com/watch?v=${putData.id}`,
      response: putData,
    };
  } catch (err) {
    return { platform: 'youtube', provider: 'direct_youtube_api', success: false, error: err?.message || String(err) };
  }
}

function rfc3986Encode(str) {
  return encodeURIComponent(String(str)).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/**
 * Builds an RFC 5849 OAuth 1.0a HMAC-SHA1 Authorization header for permanent X API v2 keys.
 */
export function buildXOAuth1Header({
  method,
  url,
  apiKey,
  apiKeySecret,
  accessToken,
  accessTokenSecret,
  nonce = crypto.randomBytes(16).toString('hex'),
  timestamp = String(Math.floor(Date.now() / 1000)),
}) {
  const oauthParams = {
    oauth_consumer_key: apiKey,
    oauth_nonce: nonce,
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: timestamp,
    oauth_token: accessToken,
    oauth_version: '1.0',
  };

  const paramString = Object.keys(oauthParams)
    .sort()
    .map((k) => `${rfc3986Encode(k)}=${rfc3986Encode(oauthParams[k])}`)
    .join('&');

  const signatureBase = [
    method.toUpperCase(),
    rfc3986Encode(url),
    rfc3986Encode(paramString),
  ].join('&');

  const signingKey = `${rfc3986Encode(apiKeySecret)}&${rfc3986Encode(accessTokenSecret)}`;
  const signature = crypto.createHmac('sha1', signingKey).update(signatureBase).digest('base64');

  const headerParams = { ...oauthParams, oauth_signature: signature };
  return (
    'OAuth ' +
    Object.keys(headerParams)
      .sort()
      .map((k) => `${rfc3986Encode(k)}="${rfc3986Encode(headerParams[k])}"`)
      .join(', ')
  );
}

const X_SECRETS_BUCKET = 'autopilot-secrets';
const X_TOKEN_OBJECT_PATH = 'x-oauth-token.json';

function getDefaultPublisherEnvPath() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env');
}

function getSupabaseSecretClientConfig(env) {
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || env.AUTOPILOT_LIBRARY_SUPABASE_URL || env.VITE_SUPABASE_URL;
  const supabaseKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY || null;
  if (!supabaseUrl || !isValidSecret(supabaseKey) || supabaseUrl.includes('dummy.supabase.co')) {
    return null;
  }
  return { supabaseUrl, supabaseKey };
}

function persistRefreshTokenToEnvFile(envFilePath, newRefreshToken) {
  if (!envFilePath || !fs.existsSync(envFilePath)) return false;
  try {
    const content = fs.readFileSync(envFilePath, 'utf-8');
    if (/^X_REFRESH_TOKEN=.*$/m.test(content)) {
      const updated = content.replace(/^X_REFRESH_TOKEN=.*$/m, `X_REFRESH_TOKEN=${newRefreshToken}`);
      fs.writeFileSync(envFilePath, updated, 'utf-8');
    } else {
      const sep = content.endsWith('\n') ? '' : '\n';
      fs.writeFileSync(envFilePath, `${content}${sep}X_REFRESH_TOKEN=${newRefreshToken}\n`, 'utf-8');
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Refreshes an X OAuth 2.0 access token using X_CLIENT_ID + X_REFRESH_TOKEN
 * (with optional Basic auth when X_CLIENT_SECRET is configured) and persists
 * any rotated refresh token to local gitignored .env and/or private Supabase Storage.
 */
export async function refreshXOAuth2Token(env = process.env, { storePath = null } = {}) {
  const clientId = String(env.X_CLIENT_ID || '').trim();
  const clientSecret = String(env.X_CLIENT_SECRET || '').trim();
  let currentRefreshToken = String(env.X_REFRESH_TOKEN || '').trim();

  if (!isValidSecret(clientId) || !isValidSecret(currentRefreshToken)) {
    return { ok: false, error: 'Missing X_CLIENT_ID or X_REFRESH_TOKEN.' };
  }

  // Load newer rotated refresh token from private Supabase Storage if configured
  const sbCfg = getSupabaseSecretClientConfig(env);
  if (sbCfg) {
    try {
      const supabase = createClient(sbCfg.supabaseUrl, sbCfg.supabaseKey);
      const { data, error } = await supabase.storage.from(X_SECRETS_BUCKET).download(X_TOKEN_OBJECT_PATH);
      if (!error && data) {
        const parsed = JSON.parse(await data.text());
        if (isValidSecret(parsed?.refresh_token)) {
          currentRefreshToken = parsed.refresh_token.trim();
        }
      }
    } catch {
      // Fall back to env.X_REFRESH_TOKEN
    }
  }

  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
  if (isValidSecret(clientSecret)) {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    headers.Authorization = `Basic ${basic}`;
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: currentRefreshToken,
    client_id: clientId,
  });

  try {
    const res = await fetch('https://api.twitter.com/2/oauth2/token', {
      method: 'POST',
      headers,
      body,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.access_token) {
      const detail = data?.error_description || data?.error || data?.detail || '';
      return {
        ok: false,
        error: `X OAuth2 refresh HTTP ${res.status}${detail ? `: ${detail}` : ''}`,
      };
    }

    const rotatedToken = isValidSecret(data.refresh_token) ? data.refresh_token.trim() : null;
    if (rotatedToken) {
      env.X_REFRESH_TOKEN = rotatedToken;

      const targetEnvPath =
        storePath || (env === process.env && process.env.CI !== 'true' ? getDefaultPublisherEnvPath() : null);
      if (targetEnvPath) {
        persistRefreshTokenToEnvFile(targetEnvPath, rotatedToken);
      }

      if (sbCfg) {
        try {
          const supabase = createClient(sbCfg.supabaseUrl, sbCfg.supabaseKey);
          const payload = Buffer.from(
            JSON.stringify({ refresh_token: rotatedToken, updated_at: new Date().toISOString() }, null, 2),
            'utf-8'
          );
          const { error: uploadErr } = await supabase.storage
            .from(X_SECRETS_BUCKET)
            .upload(X_TOKEN_OBJECT_PATH, payload, { contentType: 'application/json', upsert: true });
          if (uploadErr && /bucket.*not.*found/i.test(uploadErr.message || '')) {
            await supabase.storage.createBucket(X_SECRETS_BUCKET, { public: false }).catch(() => {});
            await supabase.storage
              .from(X_SECRETS_BUCKET)
              .upload(X_TOKEN_OBJECT_PATH, payload, { contentType: 'application/json', upsert: true });
          }
        } catch {
          // Non-fatal storage persistence failure
        }
      }
    }

    return {
      ok: true,
      accessToken: data.access_token,
      refreshToken: rotatedToken || currentRefreshToken,
    };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}

export async function publishDirectX({ copy, env = process.env } = {}) {
  const clientId = env.X_CLIENT_ID?.trim();
  const refreshToken = env.X_REFRESH_TOKEN?.trim();
  const useOauth2Refresh = isValidSecret(clientId) && isValidSecret(refreshToken);

  const apiKey = env.X_API_KEY?.trim();
  const apiKeySecret = env.X_API_KEY_SECRET?.trim();
  const accessToken = env.X_ACCESS_TOKEN?.trim();
  const accessTokenSecret = env.X_ACCESS_TOKEN_SECRET?.trim();
  const useOauth1 =
    !useOauth2Refresh &&
    isValidSecret(apiKey) &&
    isValidSecret(apiKeySecret) &&
    isValidSecret(accessToken) &&
    isValidSecret(accessTokenSecret);

  if (!useOauth2Refresh && !useOauth1 && !isValidSecret(accessToken)) {
    return {
      platform: 'x',
      provider: 'direct_x_api',
      success: false,
      error: 'Missing X credentials (X_CLIENT_ID + X_REFRESH_TOKEN, OAuth 1.0a keys, or X_ACCESS_TOKEN).',
    };
  }

  const endpoint = 'https://api.twitter.com/2/tweets';
  let authHeader;
  let provider;

  if (useOauth2Refresh) {
    provider = 'direct_x_oauth2_refresh';
    const refreshed = await refreshXOAuth2Token(env);
    if (!refreshed.ok || !refreshed.accessToken) {
      return {
        platform: 'x',
        provider,
        success: false,
        error: refreshed.error || 'Failed to refresh X OAuth 2.0 access token.',
      };
    }
    authHeader = `Bearer ${refreshed.accessToken}`;
  } else if (useOauth1) {
    provider = 'direct_x_oauth1a';
    authHeader = buildXOAuth1Header({
      method: 'POST',
      url: endpoint,
      apiKey,
      apiKeySecret,
      accessToken,
      accessTokenSecret,
    });
  } else {
    provider = 'direct_x_oauth2';
    authHeader = `Bearer ${accessToken}`;
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: String(copy?.xPost || copy?.shortPost || '').trim().slice(0, 280) }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.data?.id) {
      const detail = data?.detail || data?.title || '';
      return {
        platform: 'x',
        provider,
        success: false,
        error: `X API HTTP ${res.status}${detail ? `: ${detail}` : ''}`,
      };
    }
    return {
      platform: 'x',
      provider,
      success: true,
      postId: data.data.id,
      postUrl: `https://x.com/i/web/status/${data.data.id}`,
      response: data,
    };
  } catch (err) {
    return {
      platform: 'x',
      provider,
      success: false,
      error: err?.message || String(err),
    };
  }
}

export async function publishDirectTelegram({ brand, copy, media, env = process.env } = {}) {
  const routing = resolveBrandPlatformTargets({ platform: 'telegram', brand, env });
  const token = (routing.tokenOverride || env.TELEGRAM_BOT_TOKEN)?.trim();
  const chatTargets = routing.targets;
  if (!isValidSecret(token) || chatTargets.length === 0) {
    return { platform: 'telegram', provider: 'direct_telegram_bot', success: false, error: 'Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID' };
  }

  const caption = String(copy?.telegramPost || copy?.shortPost || copy?.videoCaption || '').trim().slice(0, 1020);
  const carouselFiles = (Array.isArray(media?.carouselPaths) ? media.carouselPaths : [])
    .filter((p) => p && fs.existsSync(p))
    .slice(0, 10);
  const isCarousel = media?.formatId === 'editorial_carousel' && carouselFiles.length >= 2;
  const isReelVideo = Boolean((media?.formatId === 'editorial_motion_reel' || media?.formatId === 'product_demo_reel') && media?.videoPath && fs.existsSync(media.videoPath));
  const accountResults = [];

  for (let chatId of chatTargets) {
    const isNumericChatId = /^-?\d+$/.test(chatId);
    if (!isNumericChatId) {
      if (chatId.replace(/^@/, '').toLowerCase().endsWith('bot')) {
        accountResults.push({
          accountId: chatId,
          success: false,
          postId: null,
          postUrl: null,
          error: `TELEGRAM_CHAT_ID ("${chatId}") looks like a bot username. Bots cannot message themselves — set it to your Telegram channel @username or numeric chat ID.`,
        });
        continue;
      }
      if (!chatId.startsWith('@')) {
        chatId = `@${chatId}`;
      }
    }
    try {
      let res;
      if (isCarousel) {
        const fd = new FormData();
        fd.append('chat_id', chatId);
        const mediaSpec = carouselFiles.map((filePath, idx) => {
          const field = `slide_${idx}`;
          fd.append(field, new Blob([fs.readFileSync(filePath)], { type: getMimeType(filePath) }), path.basename(filePath));
          return {
            type: 'photo',
            media: `attach://${field}`,
            ...(idx === 0 ? { caption } : {}),
          };
        });
        fd.append('media', JSON.stringify(mediaSpec));
        res = await fetch(`https://api.telegram.org/bot${token}/sendMediaGroup`, { method: 'POST', body: fd });
      } else if (isReelVideo) {
        const fd = new FormData();
        fd.append('chat_id', chatId);
        fd.append('caption', caption);
        fd.append('video', new Blob([fs.readFileSync(media.videoPath)], { type: getMimeType(media.videoPath) }), path.basename(media.videoPath));
        res = await fetch(`https://api.telegram.org/bot${token}/sendVideo`, { method: 'POST', body: fd });
      } else if (media?.cardPath && fs.existsSync(media.cardPath)) {
        const fd = new FormData();
        fd.append('chat_id', chatId);
        fd.append('caption', caption);
        fd.append('photo', new Blob([fs.readFileSync(media.cardPath)], { type: getMimeType(media.cardPath) }), path.basename(media.cardPath));
        res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, { method: 'POST', body: fd });
      } else {
        res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text: caption }),
        });
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        const desc = data?.description ? `: ${data.description}` : '';
        accountResults.push({
          accountId: chatId,
          success: false,
          postId: null,
          postUrl: null,
          error: `Telegram HTTP ${res.status}${desc}`,
        });
        continue;
      }
      const msgId = Array.isArray(data.result) ? data.result[0]?.message_id : data.result?.message_id;
      accountResults.push({
        accountId: chatId,
        success: true,
        postId: String(msgId || ''),
        postUrl: null,
        response: data,
      });
    } catch (err) {
      accountResults.push({
        accountId: chatId,
        success: false,
        postId: null,
        postUrl: null,
        error: err?.message || String(err),
      });
    }
  }

  const successes = accountResults.filter((r) => r.success);
  if (successes.length === 0) {
    return {
      platform: 'telegram',
      provider: 'direct_telegram_bot',
      success: false,
      error: accountResults.map((r) => (accountResults.length > 1 ? `[${r.accountId}] ${r.error}` : r.error)).join('; '),
      ...(accountResults.length > 1 ? { accountResults } : {}),
    };
  }

  const primary = successes[0];
  return {
    platform: 'telegram',
    provider: 'direct_telegram_bot',
    success: true,
    postId: primary.postId,
    postUrl: primary.postUrl,
    response: primary.response,
    ...(accountResults.length > 1 ? { accountResults } : {}),
  };
}

const TIKTOK_TOKEN_OBJECT_PATH = 'tiktok-oauth-token.json';

function persistKeyToEnvFile(envFilePath, keyName, value) {
  if (!envFilePath || !fs.existsSync(envFilePath)) return false;
  try {
    const content = fs.readFileSync(envFilePath, 'utf-8');
    const re = new RegExp(`^${keyName}=.*$`, 'm');
    if (re.test(content)) {
      fs.writeFileSync(envFilePath, content.replace(re, `${keyName}=${value}`), 'utf-8');
    } else {
      const sep = content.endsWith('\n') ? '' : '\n';
      fs.writeFileSync(envFilePath, `${content}${sep}${keyName}=${value}\n`, 'utf-8');
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Refreshes a TikTok API v2 OAuth 2.0 access token using TIKTOK_CLIENT_KEY,
 * TIKTOK_CLIENT_SECRET, and TIKTOK_REFRESH_TOKEN, persisting any rotated
 * refresh token to local gitignored .env and/or private Supabase Storage.
 */
export async function refreshTikTokOAuth2Token(env = process.env, { storePath = null } = {}) {
  const clientKey = String(env.TIKTOK_CLIENT_KEY || '').trim();
  const clientSecret = String(env.TIKTOK_CLIENT_SECRET || '').trim();
  let currentRefreshToken = String(env.TIKTOK_REFRESH_TOKEN || '').trim();

  if (!isValidSecret(clientKey) || !isValidSecret(clientSecret) || !isValidSecret(currentRefreshToken)) {
    return { ok: false, error: 'Missing TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, or TIKTOK_REFRESH_TOKEN.' };
  }

  const sbCfg = getSupabaseSecretClientConfig(env);
  if (sbCfg) {
    try {
      const supabase = createClient(sbCfg.supabaseUrl, sbCfg.supabaseKey);
      const { data, error } = await supabase.storage.from(X_SECRETS_BUCKET).download(TIKTOK_TOKEN_OBJECT_PATH);
      if (!error && data) {
        const parsed = JSON.parse(await data.text());
        if (isValidSecret(parsed?.refresh_token)) {
          currentRefreshToken = parsed.refresh_token.trim();
        }
      }
    } catch {
      // Fall back to env.TIKTOK_REFRESH_TOKEN
    }
  }

  const body = new URLSearchParams({
    client_key: clientKey,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
    refresh_token: currentRefreshToken,
  });

  try {
    const res = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cache-Control': 'no-cache',
      },
      body,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.access_token) {
      const detail = data?.error_description || data?.error || data?.message || '';
      return {
        ok: false,
        error: `TikTok OAuth2 refresh HTTP ${res.status}${detail ? `: ${detail}` : ''}`,
      };
    }

    const rotatedToken = isValidSecret(data.refresh_token) ? data.refresh_token.trim() : null;
    if (rotatedToken) {
      env.TIKTOK_REFRESH_TOKEN = rotatedToken;

      const targetEnvPath =
        storePath || (env === process.env && process.env.CI !== 'true' ? getDefaultPublisherEnvPath() : null);
      if (targetEnvPath) {
        persistKeyToEnvFile(targetEnvPath, 'TIKTOK_REFRESH_TOKEN', rotatedToken);
      }

      if (sbCfg) {
        try {
          const supabase = createClient(sbCfg.supabaseUrl, sbCfg.supabaseKey);
          const payload = Buffer.from(
            JSON.stringify({ refresh_token: rotatedToken, updated_at: new Date().toISOString() }, null, 2),
            'utf-8'
          );
          const { error: uploadErr } = await supabase.storage
            .from(X_SECRETS_BUCKET)
            .upload(TIKTOK_TOKEN_OBJECT_PATH, payload, { contentType: 'application/json', upsert: true });
          if (uploadErr && /bucket.*not.*found/i.test(uploadErr.message || '')) {
            await supabase.storage.createBucket(X_SECRETS_BUCKET, { public: false }).catch(() => {});
            await supabase.storage
              .from(X_SECRETS_BUCKET)
              .upload(TIKTOK_TOKEN_OBJECT_PATH, payload, { contentType: 'application/json', upsert: true });
          }
        } catch {
          // Non-fatal storage persistence failure
        }
      }
    }

    return {
      ok: true,
      accessToken: data.access_token,
      refreshToken: rotatedToken || currentRefreshToken,
    };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}

export async function publishDirectTikTok({ brand, copy, media, runId = `tt_${Date.now()}`, env = process.env } = {}) {
  const hasRefresh = Boolean(
    isValidSecret(env.TIKTOK_CLIENT_KEY) &&
    isValidSecret(env.TIKTOK_CLIENT_SECRET) &&
    isValidSecret(env.TIKTOK_REFRESH_TOKEN)
  );
  const rawToken = isValidSecret(env.TIKTOK_ACCESS_TOKEN) ? env.TIKTOK_ACCESS_TOKEN.trim() : null;

  if (!hasRefresh && !rawToken) {
    return {
      platform: 'tiktok',
      provider: 'direct_tiktok_api',
      success: false,
      error: 'Missing TikTok credentials (TIKTOK_CLIENT_KEY + TIKTOK_CLIENT_SECRET + TIKTOK_REFRESH_TOKEN, or TIKTOK_ACCESS_TOKEN).',
    };
  }

  const provider = hasRefresh ? 'direct_tiktok_oauth2_refresh' : 'direct_tiktok_oauth2';
  let accessToken = rawToken;
  if (hasRefresh) {
    const refreshed = await refreshTikTokOAuth2Token(env);
    if (!refreshed.ok || !refreshed.accessToken) {
      return {
        platform: 'tiktok',
        provider,
        success: false,
        error: refreshed.error || 'Failed to refresh TikTok OAuth 2.0 access token.',
      };
    }
    accessToken = refreshed.accessToken;
  }

  const postMode = String(env.TIKTOK_POST_MODE || 'direct').trim().toLowerCase();
  const privacyLevel = String(env.TIKTOK_PRIVACY_LEVEL || 'PUBLIC_TO_EVERYONE').trim().toUpperCase();
  const titleText = String(copy?.videoCaption || copy?.shortPost || copy?.hook || brand?.name || 'SentAIent').trim();
  const videoPath = media?.videoPath && fs.existsSync(media.videoPath) ? media.videoPath : null;
  const cardPath = media?.cardPath && fs.existsSync(media.cardPath) ? media.cardPath : null;

  const authHeaders = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json; charset=UTF-8',
  };

  // --- Video path: FILE_UPLOAD (zero domain verification needed) ---
  if (videoPath) {
    try {
      const bytes = fs.readFileSync(videoPath);
      const videoSize = bytes.length;
      const chunkSize = videoSize <= 64 * 1024 * 1024 ? videoSize : 10 * 1024 * 1024;
      const totalChunkCount = Math.ceil(videoSize / chunkSize);

      const initUrl =
        postMode === 'inbox'
          ? 'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/'
          : 'https://open.tiktokapis.com/v2/post/publish/video/init/';

      const initBody = {
        ...(postMode === 'inbox'
          ? {}
          : {
              post_info: {
                title: titleText.slice(0, 2200),
                privacy_level: privacyLevel,
                disable_duet: false,
                disable_comment: false,
                disable_stitch: false,
                is_aigc: true,
              },
            }),
        source_info: {
          source: 'FILE_UPLOAD',
          video_size: videoSize,
          chunk_size: chunkSize,
          total_chunk_count: totalChunkCount,
        },
      };

      const initRes = await fetch(initUrl, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(initBody),
      });
      const initData = await initRes.json().catch(() => null);
      const errCode = initData?.error?.code;
      if (!initRes.ok || (errCode && errCode !== 'ok') || !initData?.data?.upload_url) {
        return {
          platform: 'tiktok',
          provider,
          success: false,
          error: `TikTok video init HTTP ${initRes.status}: ${initData?.error?.message || errCode || JSON.stringify(initData || {}).slice(0, 240)}`,
        };
      }

      const { upload_url: uploadUrl, publish_id: publishId } = initData.data;
      for (let i = 0; i < totalChunkCount; i += 1) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, videoSize);
        const chunk = bytes.subarray(start, end);
        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': getMimeType(videoPath),
            'Content-Length': String(chunk.length),
            'Content-Range': `bytes ${start}-${end - 1}/${videoSize}`,
          },
          body: chunk,
        });
        if (!putRes.ok && putRes.status !== 201 && putRes.status !== 206) {
          return {
            platform: 'tiktok',
            provider,
            success: false,
            error: `TikTok video chunk upload HTTP ${putRes.status} (chunk ${i + 1}/${totalChunkCount})`,
          };
        }
      }

      return {
        platform: 'tiktok',
        provider,
        success: true,
        postId: publishId || null,
        postUrl: null,
        response: { mode: postMode, mediaType: 'VIDEO', publishId, privacyLevel },
      };
    } catch (err) {
      return { platform: 'tiktok', provider, success: false, error: err?.message || String(err) };
    }
  }

  // --- Photo path: PULL_FROM_URL (auto-convert PNG -> JPEG since TikTok rejects PNG) ---
  if (!cardPath) {
    return {
      platform: 'tiktok',
      provider,
      success: false,
      error: 'No video or image file available for TikTok post.',
    };
  }

  let tempJpgPath = null;
  try {
    let uploadFilePath = cardPath;
    if (path.extname(cardPath).toLowerCase() === '.png') {
      const { default: sharp } = await import('sharp');
      tempJpgPath = path.join(path.dirname(cardPath), `${path.basename(cardPath, '.png')}_tiktok.jpg`);
      await sharp(cardPath)
        .withXmp(buildAiProvenanceXmp({ brandName: brand?.name || 'SentAIent' }))
        .jpeg({ quality: 92 })
        .toFile(tempJpgPath);
      uploadFilePath = tempJpgPath;
    }

    const hosted = await uploadMediaToPublicUrl({ filePath: uploadFilePath, runId, env });
    if (!hosted.ok || !hosted.url) {
      return {
        platform: 'tiktok',
        provider,
        success: false,
        error: hosted.error || 'Failed to upload TikTok photo to public URL.',
      };
    }

    const payload = {
      media_type: 'PHOTO',
      post_mode: postMode === 'inbox' ? 'MEDIA_UPLOAD' : 'DIRECT_POST',
      post_info: {
        title: String(copy?.hook || brand?.name || 'SentAIent').trim().slice(0, 90),
        description: titleText.slice(0, 4000),
        privacy_level: privacyLevel,
        disable_comment: false,
        auto_add_music: true,
        is_aigc: true,
      },
      source_info: {
        source: 'PULL_FROM_URL',
        photo_cover_index: 0,
        photo_images: [hosted.url],
      },
    };

    const res = await fetch('https://open.tiktokapis.com/v2/post/publish/content/init/', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    const errCode = data?.error?.code;
    if (!res.ok || (errCode && errCode !== 'ok') || !data?.data?.publish_id) {
      return {
        platform: 'tiktok',
        provider,
        success: false,
        error: `TikTok photo init HTTP ${res.status}: ${data?.error?.message || errCode || JSON.stringify(data || {}).slice(0, 240)}`,
      };
    }

    return {
      platform: 'tiktok',
      provider,
      success: true,
      postId: data.data.publish_id,
      postUrl: null,
      response: { mode: postMode, mediaType: 'PHOTO', publishId: data.data.publish_id, hostedVia: hosted.provider, privacyLevel },
    };
  } catch (err) {
    return { platform: 'tiktok', provider, success: false, error: err?.message || String(err) };
  } finally {
    if (tempJpgPath && fs.existsSync(tempJpgPath)) {
      try { fs.unlinkSync(tempJpgPath); } catch {}
    }
  }
}

const DIRECT_DISPATCHERS = {
  linkedin: publishDirectLinkedIn,
  facebook: publishDirectFacebook,
  instagram: publishDirectInstagram,
  bluesky: publishDirectBluesky,
  youtube: publishDirectYouTube,
  x: publishDirectX,
  telegram: publishDirectTelegram,
  tiktok: publishDirectTikTok,
};

/**
 * Publishes to all requested platforms that have valid direct official API credentials.
 */
export async function publishViaDirectApis({
  platforms = [],
  brand,
  format,
  copy,
  media,
  runId,
  env = process.env,
  dryRun = false,
} = {}) {
  const detection = detectDirectPublishers(env);
  const attemptedPlatforms = [];
  const succeededPlatforms = [];
  const failedPlatforms = [];
  const skippedPlatforms = [];
  const results = [];

  for (const raw of platforms) {
    const p = String(raw || '').trim().toLowerCase();
    const dispatcher = DIRECT_DISPATCHERS[p];
    if (!dispatcher || !detection.statuses[p]?.ready) {
      skippedPlatforms.push(p);
      continue;
    }

    attemptedPlatforms.push(p);
    if (dryRun) {
      results.push({
        method: `direct:${p}`,
        provider: detection.statuses[p].mode,
        platforms: [p],
        success: true,
        dryRun: true,
        notes: detection.statuses[p].notes,
      });
      succeededPlatforms.push(p);
      continue;
    }

    const res = await dispatcher({ brand, format, copy, media, runId, env });
    if (res.skipped) {
      skippedPlatforms.push(p);
      continue;
    }

    results.push({
      method: `direct:${p}`,
      provider: res.provider,
      platforms: [p],
      success: Boolean(res.success),
      postId: res.postId || null,
      postUrl: res.postUrl || null,
      ...(Array.isArray(res.accountResults) && res.accountResults.length > 0 ? { accountResults: res.accountResults } : {}),
      ...(res.error ? { error: res.error } : {}),
      ...(res.response ? { response: res.response } : {}),
    });

    if (res.success) succeededPlatforms.push(p);
    else failedPlatforms.push(p);
  }

  return {
    attemptedPlatforms,
    succeededPlatforms,
    failedPlatforms,
    skippedPlatforms,
    results,
  };
}

/**
 * Normalizes immediate live URLs returned by direct platform publishers for ledger tracking.
 */
export function extractLiveUrlsFromResults(results = []) {
  const urls = [];
  for (const r of results || []) {
    if (!r?.success) continue;
    const platform = r.platforms?.[0] || r.platform || 'unknown';
    if (Array.isArray(r.accountResults) && r.accountResults.length > 0) {
      for (const acc of r.accountResults) {
        if (!acc?.success || (!acc?.postUrl && platform !== 'telegram')) continue;
        urls.push({
          platform,
          accountId: acc.accountId || null,
          ...(acc.placement ? { placement: acc.placement } : {}),
          url: acc.postUrl || null,
          postId: acc.postId || null,
          status: 'completed',
          provider: r.provider || 'direct_api',
        });
      }
      continue;
    }
    if (!r?.postUrl && platform !== 'telegram') continue;
    urls.push({
      platform,
      url: r.postUrl || null,
      postId: r.postId || null,
      status: 'completed',
      provider: r.provider || 'direct_api',
    });
  }
  return urls;
}
