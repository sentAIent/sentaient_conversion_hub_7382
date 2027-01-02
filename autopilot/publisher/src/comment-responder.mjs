import fs from 'fs';
import path from 'path';
import { UploadPost } from 'upload-post';
import { PUBLISHER_ROOT, loadPublisherEnv } from './env.mjs';
import { loadBrandCatalog } from './rotation.mjs';
import { resolveStoreMessaging } from './store-status.mjs';
import { buildMayaHandoffUrl, buildTrackingUrl } from './utm.mjs';
import { BRAND_COMMENT_KEYWORDS } from './platform-growth-rules.mjs';
import { loadRemoteJsonState, saveRemoteJsonState } from './library-publisher.mjs';
import { runMayaDmInboxAgent, notifyDmEscalationOrHotLead } from './maya-dm-agent.mjs';

const REPLIED_CACHE_PATH = path.join(PUBLISHER_ROOT, 'logs', 'replied_comments.json');
const REMOTE_REPLIED_COMMENTS_OBJECT = 'replied-comments.json';
const CONVERSION_LOG_PATH = path.join(PUBLISHER_ROOT, 'logs', 'comment_conversion_log.json');
const REMOTE_CONVERSION_LOG_OBJECT = 'comment-conversion-log.json';
const PRICING_OFFERS_PATH = path.join(PUBLISHER_ROOT, 'config', 'pricing-offers.json');
const BRAND_ACCOUNTS_PATH = path.join(PUBLISHER_ROOT, 'config', 'brand-accounts.json');
const META_GRAPH_VERSION = 'v22.0';
const DEFAULT_FB_PAGE_ID = '215095011697482';

function getLinkedinApiVersion(env = process.env) {
  const override = String(env.LINKEDIN_API_VERSION || '').trim();
  if (/^\d{6}$/.test(override)) return override;
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 2);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Loads the first active, non-expired verified Stripe offer matching `brandId` or global scope.
 * Never fabricates unverified discounts.
 */
export function loadActiveVerifiedPromoForBrand(brandId = '', offersPath = PRICING_OFFERS_PATH) {
  try {
    if (!fs.existsSync(offersPath)) return null;
    const parsed = JSON.parse(fs.readFileSync(offersPath, 'utf-8'));
    const offers = Array.isArray(parsed?.offers) ? parsed.offers : Array.isArray(parsed) ? parsed : [];
    const now = Date.now();
    const normBrand = String(brandId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    for (const o of offers) {
      if (!o || o.active === false || !o.code) continue;
      if (o.startsAt && new Date(o.startsAt).getTime() > now) continue;
      if (o.expiresAt && new Date(o.expiresAt).getTime() < now) continue;
      const scopeBrands = Array.isArray(o.brands)
        ? o.brands.map((b) => String(b || '').toLowerCase().replace(/[^a-z0-9]/g, ''))
        : [];
      const brandMatches = scopeBrands.length === 0 || scopeBrands.includes('all') || (normBrand && scopeBrands.includes(normBrand));
      if (!brandMatches) continue;
      return {
        code: String(o.code).trim(),
        percentOff: Number.isFinite(Number(o.percentOff)) ? Number(o.percentOff) : null,
        amountOffCents: Number.isFinite(Number(o.amountOffCents)) ? Number(o.amountOffCents) : null,
        headline: String(o.headline || o.label || '').trim() || null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

const SPAM_RE = /http:\/\/|https:\/\/|whatsapp|crypto promo|dm for collab|follow back|telegram\.me|t\.me\//i;

// Map keyword -> brandId (case-insensitive)
const KEYWORD_TO_BRAND = Object.entries(BRAND_COMMENT_KEYWORDS).map(([brandId, keyword]) => ({
  brandId,
  keyword: String(keyword).toUpperCase(),
  regex: new RegExp(`\\b${String(keyword).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'),
}));

export function detectTriggeredBrandKeyword(text = '') {
  const raw = String(text || '').trim();
  if (!raw || raw.length < 2 || SPAM_RE.test(raw)) return null;
  // Exact/standalone match wins first (e.g. "LEGAL", "CALM!", "AI")
  const normalizedToken = raw.replace(/[^a-z0-9]/gi, '').toUpperCase();
  const exact = KEYWORD_TO_BRAND.find((k) => k.keyword === normalizedToken);
  if (exact) return { keyword: exact.keyword, brandId: exact.brandId };

  for (const entry of KEYWORD_TO_BRAND) {
    // Avoid false positives on generic "ai" unless standalone or clearly requested
    if (entry.keyword === 'AI') {
      if (/\b(?:send|dm|link|comment|want|try)\s+ai\b/i.test(raw)) {
        return { keyword: entry.keyword, brandId: entry.brandId };
      }
      continue;
    }
    if (entry.regex.test(raw)) {
      return { keyword: entry.keyword, brandId: entry.brandId };
    }
  }
  return null;
}

export function classifyCommentIntent(text) {
  const clean = String(text || '').trim().toLowerCase();
  if (!clean || clean.length < 2) return 'ignore';
  if (SPAM_RE.test(clean)) return 'ignore';

  const normalizedToken = clean.replace(/[^a-z0-9]/g, '').toUpperCase();
  if (KEYWORD_TO_BRAND.some((k) => k.keyword === normalizedToken)) {
    return 'keyword_trigger';
  }
  if (/\b(ios|iphone|android|app store|google play|play store|download|apk|ipa)\b/i.test(clean)) {
    return 'store_question';
  }
  if (/\b(link|url|website|where|how to try|how do i use|access|sign up|signup)\b/i.test(clean)) {
    return 'link_request';
  }
  if (/\b(price|cost|free|paid|subscription|pricing)\b/i.test(clean)) {
    return 'pricing_question';
  }
  if (/\b(maya|avatar|voice|ai concierge|3d)\b/i.test(clean)) {
    return 'maya_interest';
  }
  if (detectTriggeredBrandKeyword(text)) {
    return 'keyword_trigger';
  }
  if (/\b(cool|awesome|fire|love|amazing|nice|sick|wow)\b/i.test(clean)) {
    return 'general_praise';
  }
  return 'ignore';
}

export function buildPrivateDmReply({
  brand,
  commentText = '',
  intent = 'keyword_trigger',
  platform = 'instagram_dm',
  activePromo = null,
} = {}) {
  const activeBrand = brand || {
    id: 'sentaient',
    name: 'SentAIent',
    webUrl: 'https://sentaient.com',
    signupUrl: 'https://sentaient.com/register',
  };
  const webUrl = buildTrackingUrl(activeBrand.webUrl, {
    platform,
    brandId: activeBrand.id,
    angle: `dm_${intent}`,
  });
  const mayaUrl = buildMayaHandoffUrl({
    brand: activeBrand,
    hook: String(commentText || activeBrand.name).slice(0, 60),
    platform,
    angle: `dm_${intent}`,
  });
  const promo = activePromo === null ? loadActiveVerifiedPromoForBrand(activeBrand.id) : activePromo;
  const promoLine = promo?.code
    ? promo.percentOff
      ? `Verified active offer: use code ${promo.code} for ${promo.percentOff}% off at checkout.`
      : promo.amountOffCents
      ? `Verified active offer: use code ${promo.code} for $${(promo.amountOffCents / 100).toFixed(2).replace(/\.00$/, '')} off at checkout.`
      : `Verified active offer: use code ${promo.code} at checkout.`
    : null;

  if (intent === 'pricing_question') {
    return [
      `Here is the direct link to explore ${activeBrand.name} live and see current plans:`,
      webUrl,
      ...(promoLine ? ['', promoLine] : []),
      '',
      `Want help picking the best tier? Chat live with Maya (our AI pricing concierge): ${mayaUrl}`,
    ].join('\n');
  }

  if (intent === 'maya_interest') {
    return [
      `You can talk live with Maya right now inside your browser about ${activeBrand.name}:`,
      mayaUrl,
      '',
      `Or jump straight into ${activeBrand.name}: ${webUrl}`,
    ].join('\n');
  }

  if (intent === 'store_question') {
    return [
      `No App Store wait — ${activeBrand.name} runs live right now in any phone or desktop browser (zero download needed):`,
      webUrl,
      '',
      `Need a quick walkthrough or pricing? Chat live with Maya: ${mayaUrl}`,
    ].join('\n');
  }

  return [
    `Here is your direct link to try ${activeBrand.name} right in your browser (no download required):`,
    webUrl,
    ...(promoLine ? ['', promoLine] : []),
    '',
    `Want a quick walkthrough or pricing info? Chat live with Maya: ${mayaUrl}`,
  ].join('\n');
}

export function buildCommentReply({
  commentText = '',
  brand,
  platform = 'instagram',
  intent,
  dmSent = false,
} = {}) {
  const activeBrand = brand || {
    id: 'sentaient',
    name: 'SentAIent',
    webUrl: 'https://sentaient.com',
    signupUrl: 'https://sentaient.com/register',
  };
  const plat = String(platform || 'instagram').toLowerCase();
  const shortDomain = String(activeBrand.webUrl || 'https://sentaient.com')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');

  // Keep Instagram public comment replies clean and URL-free
  if (plat === 'instagram') {
    if (dmSent) {
      return `Sent you the direct link to ${activeBrand.name} in your DMs! You can also launch it anytime via the link in our bio.`;
    }
    if (intent === 'store_question') {
      return `Mobile store builds are in review — ${activeBrand.name} runs live right now in any phone or desktop browser (no download). Tap the link in our bio or visit ${shortDomain}.`;
    }
    if (intent === 'pricing_question') {
      return `You can explore plans and launch ${activeBrand.name} directly in your browser via the link in our bio (${shortDomain}).`;
    }
    if (intent === 'maya_interest') {
      return `You can talk live with Maya right in your browser about ${activeBrand.name} — tap the link in our bio or visit ${shortDomain}.`;
    }
    if (intent === 'keyword_trigger' || intent === 'link_request' || intent === 'general_praise') {
      return `Try ${activeBrand.name} live in your browser (no download needed) — tap the link in our bio or visit ${shortDomain}.`;
    }
    return null;
  }

  const store = resolveStoreMessaging(activeBrand);
  const webUrl = buildTrackingUrl(activeBrand.webUrl, {
    platform: plat,
    brandId: activeBrand.id,
    angle: `reply_${intent}`,
  });
  const signupUrl = buildTrackingUrl(activeBrand.signupUrl || 'https://sentaient.com/register', {
    platform: plat,
    brandId: activeBrand.id,
    angle: `reply_${intent}`,
  });
  const mayaUrl = buildMayaHandoffUrl({
    brand: activeBrand,
    hook: String(commentText || '').slice(0, 60),
    platform: plat,
    angle: `reply_${intent}`,
  });

  if (intent === 'store_question') {
    if (store.mode === 'all_live' && store.storeLinks.length > 0) {
      return `${activeBrand.name} is live now on ${store.storeLinks.join(' & ')} — plus you can launch instantly in your browser at ${webUrl}`;
    }
    return `Mobile store builds are in review, so ${activeBrand.name} is live RIGHT NOW in your phone or desktop browser (no download needed): ${webUrl} — Get started: ${signupUrl}`;
  }

  if (intent === 'pricing_question') {
    return `Explore plans and get started with ${activeBrand.name} directly in your browser: ${signupUrl} — open the app live: ${webUrl}`;
  }

  if (intent === 'maya_interest') {
    return `Talk live to Maya right in your browser about ${activeBrand.name} here: ${mayaUrl} — or get started at ${signupUrl}`;
  }

  if (intent === 'keyword_trigger' || intent === 'link_request' || intent === 'general_praise') {
    return `Try ${activeBrand.name} live in your browser today (no App Store wait): ${webUrl} — Get started: ${signupUrl}`;
  }

  return null;
}

export function detectBrandFromText(text, brands, fallbackBrandId = 'sentaient') {
  const kwMatch = detectTriggeredBrandKeyword(text);
  if (kwMatch) {
    const byKw = brands.find((b) => b.id === kwMatch.brandId);
    if (byKw) return byKw;
  }
  const lower = String(text || '').toLowerCase();
  for (const b of brands) {
    if (b.id !== 'sentaient' && (lower.includes(b.id.toLowerCase()) || lower.includes(b.name.toLowerCase()))) {
      return b;
    }
  }
  return brands.find((b) => b.id === fallbackBrandId) || brands.find((b) => b.id === 'sentaient') || brands[0];
}

export function loadBrandAccountsMap() {
  try {
    if (!fs.existsSync(BRAND_ACCOUNTS_PATH)) return { igAccounts: [], fbPageId: DEFAULT_FB_PAGE_ID };
    const parsed = JSON.parse(fs.readFileSync(BRAND_ACCOUNTS_PATH, 'utf-8'));
    const byId = new Map();
    const hubs = parsed?.globalDefaults?.instagramHubRouting?.hubs || {};
    for (const [id, info] of Object.entries(hubs)) {
      byId.set(id, { igId: id, handle: String(info.handle || '').replace(/^@/, ''), brandId: 'sentaient', isHub: true });
    }
    for (const [brandId, cfg] of Object.entries(parsed?.brands || {})) {
      const ids = Array.isArray(cfg.instagramAccountIds) ? cfg.instagramAccountIds : [];
      const handles = Array.isArray(cfg.handles) ? cfg.handles : [];
      ids.forEach((id, i) => {
        if (!byId.has(id)) {
          byId.set(id, { igId: id, handle: String(handles[i] || '').replace(/^@/, ''), brandId, isHub: false });
        }
      });
    }
    const fbPageId = parsed?.globalDefaults?.facebookPageIds?.[0] || DEFAULT_FB_PAGE_ID;
    return { igAccounts: Array.from(byId.values()), fbPageId };
  } catch {
    return { igAccounts: [], fbPageId: DEFAULT_FB_PAGE_ID };
  }
}

function loadRepliedIdsLocal() {
  if (!fs.existsSync(REPLIED_CACHE_PATH)) return new Set();
  try {
    const parsed = JSON.parse(fs.readFileSync(REPLIED_CACHE_PATH, 'utf-8'));
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveRepliedIdsLocal(set) {
  fs.mkdirSync(path.dirname(REPLIED_CACHE_PATH), { recursive: true });
  fs.writeFileSync(REPLIED_CACHE_PATH, JSON.stringify(Array.from(set).slice(-1500), null, 2), 'utf-8');
}

async function loadRepliedIdsSynced(env = process.env) {
  const local = loadRepliedIdsLocal();
  try {
    const remote = await loadRemoteJsonState(REMOTE_REPLIED_COMMENTS_OBJECT, env);
    if (Array.isArray(remote?.ids)) {
      for (const id of remote.ids) local.add(String(id));
    }
  } catch {
    // Non-fatal fallback to local cache
  }
  return local;
}

async function saveRepliedIdsSynced(set, env = process.env) {
  const ids = Array.from(set).slice(-1500);
  saveRepliedIdsLocal(set);
  try {
    await saveRemoteJsonState(REMOTE_REPLIED_COMMENTS_OBJECT, { updatedAt: new Date().toISOString(), ids }, env);
  } catch {
    // Non-fatal remote persist
  }
}

export async function saveCommentConversionEvents(events = [], env = process.env) {
  const valid = (Array.isArray(events) ? events : []).filter((e) => e && e.commentId && !e.dryRun);
  if (valid.length === 0) return { savedCount: 0 };
  let existing = [];
  try {
    if (fs.existsSync(CONVERSION_LOG_PATH)) {
      const local = JSON.parse(fs.readFileSync(CONVERSION_LOG_PATH, 'utf-8'));
      if (Array.isArray(local)) existing = local;
    }
  } catch {
    existing = [];
  }
  const byKey = new Map();
  for (const row of [...existing, ...valid]) {
    if (row?.commentId) byKey.set(`${row.platform || 'meta'}:${row.commentId}`, row);
  }
  const merged = Array.from(byKey.values()).slice(-1000);
  try {
    fs.mkdirSync(path.dirname(CONVERSION_LOG_PATH), { recursive: true });
    fs.writeFileSync(CONVERSION_LOG_PATH, JSON.stringify(merged, null, 2), 'utf-8');
  } catch {
    // Non-fatal local persist
  }
  try {
    await saveRemoteJsonState(REMOTE_CONVERSION_LOG_OBJECT, { updatedAt: new Date().toISOString(), events: merged }, env);
  } catch {
    // Non-fatal remote persist
  }
  return { savedCount: valid.length, totalStored: merged.length };
}

async function notifyHighIntentLeadTelegram(event, env = process.env, fetchImpl = fetch) {
  const botToken = String(env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = String(env.TELEGRAM_CHAT_ID || '').trim();
  if (!botToken || !chatId || !event || event.dryRun) return false;
  if (!['pricing_question', 'maya_interest', 'keyword_trigger'].includes(event.intent)) return false;
  const lines = [
    `High-Intent Social Lead (${event.platform})`,
    `Brand: ${event.brandId}`,
    `Intent: ${event.intent}`,
    `DM Sent: ${event.dmSent ? 'Yes' : 'No'} | Public Reply: ${event.replySent ? 'Yes' : 'No'}`,
    event.commentText ? `Comment: "${String(event.commentText).slice(0, 140)}"` : null,
    event.handoffUrl ? `Link: ${event.handoffUrl}` : null,
  ].filter(Boolean);
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: lines.join('\n'), disable_web_page_preview: true }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function loadLinkedinOrgTargetsMap() {
  try {
    if (!fs.existsSync(BRAND_ACCOUNTS_PATH)) return [{ orgUrn: 'urn:li:organization:103042291', brandId: 'sentaient' }];
    const parsed = JSON.parse(fs.readFileSync(BRAND_ACCOUNTS_PATH, 'utf-8'));
    const byUrn = new Map();
    for (const u of parsed?.globalDefaults?.linkedinAuthorUrns || []) {
      const s = String(u || '').trim();
      if (s.startsWith('urn:li:organization:')) byUrn.set(s, { orgUrn: s, brandId: 'sentaient' });
    }
    for (const [brandId, cfg] of Object.entries(parsed?.brands || {})) {
      for (const u of cfg?.linkedinAuthorUrns || []) {
        const s = String(u || '').trim();
        if (s.startsWith('urn:li:organization:') && !byUrn.has(s)) {
          byUrn.set(s, { orgUrn: s, brandId });
        }
      }
    }
    return byUrn.size > 0 ? Array.from(byUrn.values()) : [{ orgUrn: 'urn:li:organization:103042291', brandId: 'sentaient' }];
  } catch {
    return [{ orgUrn: 'urn:li:organization:103042291', brandId: 'sentaient' }];
  }
}

export async function runDirectLinkedinCommentResponder({
  dryRun = false,
  limit = 4,
  env = process.env,
  fetchImpl = fetch,
  orgTargetsOverride = null,
  repliedIdsOverride = null,
} = {}) {
  const token = String(env.LINKEDIN_ORG_ACCESS_TOKEN || env.LINKEDIN_ACCESS_TOKEN || '').trim();
  if (!token || token.length < 8) {
    return { status: dryRun ? 'dry_run_no_linkedin_token' : 'skipped_no_linkedin_token', scannedOrgs: 0, scannedPosts: 0, scannedComments: 0, repliedCount: 0, actions: [], errors: [] };
  }
  const catalog = loadBrandCatalog();
  const orgTargets = Array.isArray(orgTargetsOverride) ? orgTargetsOverride : loadLinkedinOrgTargetsMap();
  const ownOrgSet = new Set(orgTargets.map((o) => String(o.orgUrn || '').trim()));
  const repliedIds = repliedIdsOverride instanceof Set ? repliedIdsOverride : await loadRepliedIdsSynced(env);
  const headers = {
    Authorization: `Bearer ${token}`,
    'LinkedIn-Version': getLinkedinApiVersion(env),
    'X-Restli-Protocol-Version': '2.0.0',
  };

  let scannedPosts = 0;
  let scannedComments = 0;
  const actions = [];
  const errors = [];

  for (const target of orgTargets) {
    const orgUrn = String(target.orgUrn || '').trim();
    if (!orgUrn) continue;
    try {
      const postsRes = await fetchImpl(
        `https://api.linkedin.com/rest/posts?q=author&author=${encodeURIComponent(orgUrn)}&count=${Math.min(limit, 6)}`,
        { headers }
      );
      if (!postsRes.ok) {
        errors.push(`LI ${orgUrn} posts HTTP ${postsRes.status}`);
        continue;
      }
      const postsData = await postsRes.json().catch(() => ({}));
      const posts = Array.isArray(postsData?.elements) ? postsData.elements : [];

      for (const post of posts) {
        const postUrn = String(post.id || post.urn || '').trim();
        if (!postUrn) continue;
        scannedPosts += 1;
        const cRes = await fetchImpl(
          `https://api.linkedin.com/rest/socialActions/${encodeURIComponent(postUrn)}/comments?count=20`,
          { headers }
        );
        if (!cRes.ok) continue;
        const cData = await cRes.json().catch(() => ({}));
        const comments = Array.isArray(cData?.elements) ? cData.elements : [];

        for (const c of comments) {
          scannedComments += 1;
          const commentId = String(c.id || c.$URN || '').trim();
          const actor = String(c.actor || '').trim();
          const text = String(c?.message?.text || '').trim();
          if (!commentId || repliedIds.has(commentId)) continue;
          if (actor && ownOrgSet.has(actor)) continue;
          if (/^explore\s+.+\s+live\s+in\s+your\s+browser/i.test(text)) continue;

          const intent = classifyCommentIntent(text);
          if (intent === 'ignore') continue;

          const matchedBrand = detectBrandFromText(`${text} ${post.commentary || ''}`, catalog.brands, target.brandId || 'sentaient');
          const replyText = buildCommentReply({ commentText: text, brand: matchedBrand, platform: 'linkedin', intent });
          if (!replyText) continue;
          const handoffUrl = buildTrackingUrl(matchedBrand.webUrl, {
            platform: 'linkedin',
            brandId: matchedBrand.id,
            angle: `reply_${intent}`,
          });

          if (dryRun) {
            actions.push({
              platform: 'linkedin',
              accountId: orgUrn,
              postUrn,
              commentId,
              brandId: matchedBrand.id,
              intent,
              commentText: text,
              handoffUrl,
              plannedPublicReply: replyText,
              dryRun: true,
            });
            continue;
          }

          try {
            const replyRes = await fetchImpl(
              `https://api.linkedin.com/rest/socialActions/${encodeURIComponent(postUrn)}/comments`,
              {
                method: 'POST',
                headers: { ...headers, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  actor: orgUrn,
                  object: postUrn,
                  message: { text: replyText },
                }),
              }
            );
            const ok = replyRes.ok;
            if (ok) repliedIds.add(commentId);
            actions.push({
              platform: 'linkedin',
              accountId: orgUrn,
              postUrn,
              commentId,
              brandId: matchedBrand.id,
              intent,
              commentText: text,
              handoffUrl,
              replySent: ok,
              dmSent: false,
              ...(ok ? {} : { replyError: `HTTP ${replyRes.status}` }),
            });
          } catch (err) {
            actions.push({
              platform: 'linkedin',
              accountId: orgUrn,
              postUrn,
              commentId,
              brandId: matchedBrand.id,
              intent,
              replySent: false,
              dmSent: false,
              replyError: err?.message || String(err),
            });
          }
        }
      }
    } catch (err) {
      errors.push(`LI ${orgUrn}: ${err?.message || err}`);
    }
  }

  if (!dryRun && !(repliedIdsOverride instanceof Set) && actions.some((a) => a.replySent)) {
    await saveRepliedIdsSynced(repliedIds, env);
  }

  return {
    mode: 'direct_linkedin_org',
    status: dryRun ? 'dry_run' : 'completed',
    scannedOrgs: orgTargets.length,
    scannedPosts,
    scannedComments,
    repliedCount: actions.filter((a) => a.replySent || a.dryRun).length,
    errors,
    actions,
  };
}

async function deriveFacebookPageAccessToken(pageId, userToken, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(pageId)}?fields=access_token&access_token=${encodeURIComponent(userToken)}`
    );
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data?.access_token) return String(data.access_token).trim();
    }
  } catch {
    // Fall back to provided token
  }
  return userToken;
}

export async function runDirectMetaCommentResponder({
  dryRun = false,
  limit = 6,
  env = process.env,
  fetchImpl = fetch,
  accountsOverride = null,
  repliedIdsOverride = null,
} = {}) {
  const token = String(env.META_PAGE_ACCESS_TOKEN || env.FACEBOOK_PAGE_ACCESS_TOKEN || env.META_ACCESS_TOKEN || '').trim();
  if (!token || token.length < 8) {
    return { status: dryRun ? 'dry_run_no_meta_token' : 'blocked_no_meta_token', scannedPosts: 0, repliedCount: 0, dmSentCount: 0, actions: [] };
  }

  const catalog = loadBrandCatalog();
  const { igAccounts: cfgIgAccounts, fbPageId: cfgFbPageId } = loadBrandAccountsMap();
  const igAccounts = Array.isArray(accountsOverride?.igAccounts) ? accountsOverride.igAccounts : cfgIgAccounts;
  const fbPageId = String(accountsOverride?.fbPageId || env.FACEBOOK_PAGE_ID || cfgFbPageId || DEFAULT_FB_PAGE_ID).trim();

  const repliedIds = repliedIdsOverride instanceof Set ? repliedIdsOverride : await loadRepliedIdsSynced(env);
  const actions = [];
  let scannedPosts = 0;
  let scannedComments = 0;
  const errors = [];

  // 1. Scan Instagram accounts (hubs + app-specific)
  for (const acct of igAccounts) {
    const igId = String(acct.igId || '').trim();
    if (!igId) continue;
    const ownHandle = String(acct.handle || '').toLowerCase();
    try {
      const mediaRes = await fetchImpl(
        `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(igId)}/media?fields=id,caption,timestamp,permalink&limit=${Math.min(limit, 6)}&access_token=${encodeURIComponent(token)}`
      );
      if (!mediaRes.ok) {
        errors.push(`IG ${igId} media HTTP ${mediaRes.status}`);
        continue;
      }
      const mediaData = await mediaRes.json().catch(() => ({}));
      const posts = Array.isArray(mediaData?.data) ? mediaData.data : [];

      for (const post of posts) {
        scannedPosts += 1;
        const cRes = await fetchImpl(
          `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(post.id)}/comments?fields=id,text,username,timestamp,replies{id,username}&limit=25&access_token=${encodeURIComponent(token)}`
        );
        if (!cRes.ok) continue;
        const cData = await cRes.json().catch(() => ({}));
        const comments = Array.isArray(cData?.data) ? cData.data : [];

        for (const c of comments) {
          scannedComments += 1;
          const commentId = String(c.id || '').trim();
          const username = String(c.username || '').toLowerCase();
          const text = String(c.text || '').trim();
          if (!commentId || repliedIds.has(commentId)) continue;
          if (ownHandle && username === ownHandle) continue;
          const repliesList = Array.isArray(c?.replies?.data) ? c.replies.data : [];
          if (ownHandle && repliesList.some((r) => String(r.username || '').toLowerCase() === ownHandle)) {
            repliedIds.add(commentId);
            continue;
          }

          const intent = classifyCommentIntent(text);
          if (intent === 'ignore') continue;

          const matchedBrand = detectBrandFromText(`${text} ${post.caption || ''}`, catalog.brands, acct.brandId || 'sentaient');
          const dmText = buildPrivateDmReply({ brand: matchedBrand, commentText: text, intent });

          if (dryRun) {
            const publicPreview = buildCommentReply({ commentText: text, brand: matchedBrand, platform: 'instagram', intent, dmSent: true });
            actions.push({
              platform: 'instagram',
              accountId: igId,
              handle: ownHandle,
              commentId,
              brandId: matchedBrand.id,
              intent,
              commentText: text,
              plannedDm: dmText,
              plannedPublicReply: publicPreview,
              dryRun: true,
            });
            continue;
          }

          // Attempt Private Reply DM first (keyword-trigger funnel), then clean public confirmation reply
          let dmSent = false;
          let dmError = null;
          try {
            const dmRes = await fetchImpl(
              `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(igId)}/messages?access_token=${encodeURIComponent(token)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  recipient: { comment_id: commentId },
                  message: { text: dmText },
                }),
              }
            );
            if (dmRes.ok) dmSent = true;
            else dmError = `HTTP ${dmRes.status}`;
          } catch (err) {
            dmError = err?.message || String(err);
          }

          const publicReply = buildCommentReply({ commentText: text, brand: matchedBrand, platform: 'instagram', intent, dmSent });
          let replySent = false;
          let replyError = null;
          try {
            const rRes = await fetchImpl(
              `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(commentId)}/replies`,
              {
                method: 'POST',
                body: new URLSearchParams({ access_token: token, message: publicReply }),
              }
            );
            if (rRes.ok) replySent = true;
            else replyError = `HTTP ${rRes.status}`;
          } catch (err) {
            replyError = err?.message || String(err);
          }

          if (dmSent || replySent) {
            repliedIds.add(commentId);
          }
          actions.push({
            platform: 'instagram',
            accountId: igId,
            commentId,
            brandId: matchedBrand.id,
            intent,
            commentText: text,
            handoffUrl: buildTrackingUrl(matchedBrand.webUrl, { platform: 'instagram_dm', brandId: matchedBrand.id, angle: `dm_${intent}` }),
            dmSent,
            replySent,
            ...(dmError && !dmSent ? { dmError } : {}),
            ...(replyError && !replySent ? { replyError } : {}),
          });
        }
      }
    } catch (err) {
      errors.push(`IG ${igId}: ${err?.message || err}`);
    }
  }

  // 2. Scan Facebook Page posts
  if (fbPageId) {
    try {
      const pageToken = await deriveFacebookPageAccessToken(fbPageId, token, fetchImpl);
      const fbPostsRes = await fetchImpl(
        `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(fbPageId)}/posts?fields=id,message,created_time&limit=${Math.min(limit, 6)}&access_token=${encodeURIComponent(pageToken)}`
      );
      if (fbPostsRes.ok) {
        const fbPostsData = await fbPostsRes.json().catch(() => ({}));
        const fbPosts = Array.isArray(fbPostsData?.data) ? fbPostsData.data : [];

        for (const post of fbPosts) {
          scannedPosts += 1;
          const cRes = await fetchImpl(
            `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(post.id)}/comments?fields=id,message,from,created_time&limit=25&access_token=${encodeURIComponent(pageToken)}`
          );
          if (!cRes.ok) continue;
          const cData = await cRes.json().catch(() => ({}));
          const comments = Array.isArray(cData?.data) ? cData.data : [];

          for (const c of comments) {
            scannedComments += 1;
            const commentId = String(c.id || '').trim();
            const fromId = String(c?.from?.id || '').trim();
            const text = String(c.message || '').trim();
            if (!commentId || repliedIds.has(commentId)) continue;
            if (fromId && fromId === fbPageId) continue;
            if (/^explore\s+.+\s+live\s+in\s+your\s+browser/i.test(text)) continue;

            const intent = classifyCommentIntent(text);
            if (intent === 'ignore') continue;

            const matchedBrand = detectBrandFromText(`${text} ${post.message || ''}`, catalog.brands, 'sentaient');
            const fbReply = buildCommentReply({ commentText: text, brand: matchedBrand, platform: 'facebook', intent });
            if (!fbReply) continue;

            if (dryRun) {
              actions.push({
                platform: 'facebook',
                pageId: fbPageId,
                commentId,
                brandId: matchedBrand.id,
                intent,
                commentText: text,
                plannedPublicReply: fbReply,
                dryRun: true,
              });
              continue;
            }

            try {
              const rRes = await fetchImpl(
                `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(commentId)}/comments`,
                {
                  method: 'POST',
                  body: new URLSearchParams({ access_token: pageToken, message: fbReply }),
                }
              );
              const ok = rRes.ok;
              if (ok) repliedIds.add(commentId);
              actions.push({
                platform: 'facebook',
                pageId: fbPageId,
                commentId,
                brandId: matchedBrand.id,
                intent,
                replySent: ok,
                ...(ok ? {} : { replyError: `HTTP ${rRes.status}` }),
              });
            } catch (err) {
              actions.push({
                platform: 'facebook',
                pageId: fbPageId,
                commentId,
                brandId: matchedBrand.id,
                intent,
                replySent: false,
                replyError: err?.message || String(err),
              });
            }
          }
        }
      } else {
        errors.push(`FB ${fbPageId} posts HTTP ${fbPostsRes.status}`);
      }
    } catch (err) {
      errors.push(`FB ${fbPageId}: ${err?.message || err}`);
    }
  }

  if (!dryRun && !(repliedIdsOverride instanceof Set) && actions.some((a) => a.replySent || a.dmSent)) {
    await saveRepliedIdsSynced(repliedIds, env);
  }

  return {
    mode: 'direct_meta_graph',
    status: dryRun ? 'dry_run' : 'completed',
    scannedAccounts: igAccounts.length + (fbPageId ? 1 : 0),
    scannedPosts,
    scannedComments,
    repliedCount: actions.filter((a) => a.replySent || a.dryRun).length,
    dmSentCount: actions.filter((a) => a.dmSent).length,
    errors,
    actions,
  };
}

export async function runCommentResponder({
  dryRun = false,
  userOverride = null,
  limit = 8,
  apiKey = process.env.UPLOAD_POST_API_KEY,
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const metaToken = String(env.META_PAGE_ACCESS_TOKEN || env.FACEBOOK_PAGE_ACCESS_TOKEN || env.META_ACCESS_TOKEN || '').trim();
  const liToken = String(env.LINKEDIN_ORG_ACCESS_TOKEN || env.LINKEDIN_ACCESS_TOKEN || '').trim();
  if ((metaToken && metaToken.length >= 8) || (liToken && liToken.length >= 8)) {
    const meta = metaToken && metaToken.length >= 8
      ? await runDirectMetaCommentResponder({ dryRun, limit, env, fetchImpl })
      : null;
    const linkedin = liToken && liToken.length >= 8
      ? await runDirectLinkedinCommentResponder({ dryRun, limit: Math.min(limit, 4), env, fetchImpl })
      : null;
    const dmInbox = metaToken && metaToken.length >= 8
      ? await runMayaDmInboxAgent({ dryRun, limit: Math.min(limit, 10), env, fetchImpl })
      : null;
    const combinedActions = [
      ...(meta?.actions || []),
      ...(linkedin?.actions || []),
      ...(dmInbox?.actions || []),
    ];
    if (!dryRun) {
      const liveEvents = combinedActions
        .filter((a) => a.replySent || a.dmSent)
        .map((a) => ({
          timestamp: new Date().toISOString(),
          platform: a.platform,
          accountId: a.accountId || a.pageId || null,
          brandId: a.brandId,
          intent: a.intent,
          stage: a.stage || (a.platform === 'instagram_dm' ? 'dm_reply' : 'comment'),
          commentId: a.commentId,
          commentText: a.commentText || a.incomingText || '',
          dmSent: Boolean(a.dmSent),
          replySent: Boolean(a.replySent),
          escalated: Boolean(a.escalateToFounder),
          promoCode: a.promoCode || null,
          handoffUrl: a.handoffUrl || null,
        }));
      if (liveEvents.length > 0) {
        await saveCommentConversionEvents(liveEvents, env);
        for (const ev of liveEvents) {
          if (ev.stage === 'dm_reply') {
            await notifyDmEscalationOrHotLead(ev, env, fetchImpl);
          } else {
            await notifyHighIntentLeadTelegram(ev, env, fetchImpl);
          }
        }
      }
    }
    return {
      mode: 'direct_omnichannel',
      status: dryRun ? 'dry_run' : 'completed',
      meta,
      linkedin,
      dmInbox,
      scannedPosts: (meta?.scannedPosts || 0) + (linkedin?.scannedPosts || 0),
      scannedComments: (meta?.scannedComments || 0) + (linkedin?.scannedComments || 0),
      repliedCount: (meta?.repliedCount || 0) + (linkedin?.repliedCount || 0),
      dmSentCount: meta?.dmSentCount || 0,
      linkedinRepliedCount: linkedin?.repliedCount || 0,
      dmThreadsScanned: dmInbox?.threadsScanned || 0,
      dmRepliesSent: dmInbox?.repliesSent || 0,
      dmEscalations: dmInbox?.escalations || 0,
      actions: combinedActions,
      errors: [...(meta?.errors || []), ...(linkedin?.errors || []), ...(dmInbox?.errors || [])],
    };
  }

  const catalog = loadBrandCatalog();
  const profileUser = userOverride || env.UPLOAD_POST_USER || null;

  if (!apiKey) {
    return {
      status: dryRun ? 'dry_run_no_key' : 'blocked_no_credentials',
      repliedCount: 0,
      scannedPosts: 0,
      actions: [],
    };
  }

  const client = new UploadPost(apiKey);
  const historyRes = await client.getHistory({ limit }).catch(() => null);
  const history = Array.isArray(historyRes?.posts)
    ? historyRes.posts
    : Array.isArray(historyRes?.data)
    ? historyRes.data
    : [];

  if (history.length === 0) {
    return {
      status: dryRun ? 'dry_run_no_posts' : 'no_posts_found',
      repliedCount: 0,
      scannedPosts: 0,
      actions: [],
    };
  }

  const repliedIds = await loadRepliedIdsSynced(env);
  const actions = [];

  for (const post of history) {
    const postId = post.post_id || post.id || post.request_id;
    const platform = String(post.platform || 'instagram').toLowerCase();
    const user = post.user || profileUser;
    if (!postId || !user) continue;

    const commentsRes = await client
      .getPostComments({ platform, user, postId, postUrl: post.post_url || post.url, limit: 20 })
      .catch(() => null);
    const comments = Array.isArray(commentsRes?.comments) ? commentsRes.comments : [];
    const matchedBrand = detectBrandFromText(post.title || post.caption || '', catalog.brands);

    for (const c of comments) {
      const commentId = String(c.id || c.comment_id || '');
      if (!commentId || repliedIds.has(commentId)) continue;

      const text = c.text || c.message || '';
      const intent = classifyCommentIntent(text);
      if (intent === 'ignore') continue;

      const replyMessage = buildCommentReply({ commentText: text, brand: matchedBrand, platform, intent });
      if (!replyMessage) continue;

      if (dryRun) {
        actions.push({ commentId, platform, intent, commentText: text, plannedReply: replyMessage, dryRun: true });
        continue;
      }

      try {
        if (platform === 'instagram') {
          await client.publicReplyToComment({ user, commentId, message: replyMessage });
        } else {
          await client.createComment({ user, platform, commentId, postId, message: replyMessage });
        }
        repliedIds.add(commentId);
        actions.push({ commentId, platform, intent, replySent: true, message: replyMessage });
      } catch (err) {
        actions.push({ commentId, platform, intent, replySent: false, error: err?.message || String(err) });
      }
    }
  }

  if (!dryRun && actions.some((a) => a.replySent)) {
    await saveRepliedIdsSynced(repliedIds, env);
  }

  return {
    mode: 'upload_post_legacy',
    status: dryRun ? 'dry_run' : 'completed',
    scannedPosts: history.length,
    repliedCount: actions.filter((a) => a.replySent || a.dryRun).length,
    actions,
  };
}

const isCli = process.argv[1] && process.argv[1].endsWith('comment-responder.mjs');
if (isCli) {
  loadPublisherEnv();
  const dryRun = process.argv.includes('--dry-run');
  runCommentResponder({ dryRun })
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error('[CommentResponder] Error:', err?.message || err);
      process.exitCode = 1;
    });
}
