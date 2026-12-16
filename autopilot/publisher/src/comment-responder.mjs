import fs from 'fs';
import path from 'path';
import { UploadPost } from 'upload-post';
import { PUBLISHER_ROOT, loadPublisherEnv } from './env.mjs';
import { loadBrandCatalog } from './rotation.mjs';
import { resolveStoreMessaging } from './store-status.mjs';
import { buildMayaHandoffUrl, buildTrackingUrl } from './utm.mjs';

const REPLIED_CACHE_PATH = path.join(PUBLISHER_ROOT, 'logs', 'replied_comments.json');

export function classifyCommentIntent(text) {
  const clean = String(text || '').trim().toLowerCase();
  if (!clean || clean.length < 2) return 'ignore';
  if (/http:\/\/|https:\/\/|whatsapp|crypto promo|dm for collab|follow back/i.test(clean)) {
    return 'ignore';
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
  if (/\b(cool|awesome|fire|love|amazing|nice|sick|wow)\b/i.test(clean)) {
    return 'general_praise';
  }
  return 'ignore';
}

export function buildCommentReply({ commentText, brand, platform = 'instagram', intent }) {
  const activeBrand = brand || { id: 'sentaient', name: 'SentAIent', webUrl: 'https://sentaient.com', signupUrl: 'https://sentaient.com/register' };
  const store = resolveStoreMessaging(activeBrand);
  const webUrl = buildTrackingUrl(activeBrand.webUrl, { platform, brandId: activeBrand.id, angle: `reply_${intent}` });
  const signupUrl = buildTrackingUrl(activeBrand.signupUrl || 'https://sentaient.com/register', {
    platform,
    brandId: activeBrand.id,
    angle: `reply_${intent}`,
  });
  const mayaUrl = buildMayaHandoffUrl({
    brand: activeBrand,
    hook: commentText.slice(0, 60),
    platform,
    angle: `reply_${intent}`,
  });

  if (intent === 'store_question') {
    if (store.mode === 'all_live' && store.storeLinks.length > 0) {
      return `${activeBrand.name} is live now on ${store.storeLinks.join(' & ')} — plus you can launch instantly in your browser at ${webUrl}`;
    }
    return `Mobile store builds are in review, so ${activeBrand.name} is live RIGHT NOW in your phone or desktop browser (no download needed): ${webUrl} — Free signup: ${signupUrl}`;
  }

  if (intent === 'pricing_question') {
    return `You can create a free account today and test ${activeBrand.name} directly in your browser at ${signupUrl} — open the app now: ${webUrl}`;
  }

  if (intent === 'maya_interest') {
    return `Talk live to Maya right in your browser about ${activeBrand.name} here: ${mayaUrl} — or sign up free at ${signupUrl}`;
  }

  if (intent === 'link_request' || intent === 'general_praise') {
    return `Try ${activeBrand.name} live in your browser today (zero App Store wait): ${webUrl} — Free signup at ${signupUrl}`;
  }

  return null;
}

function detectBrandFromText(text, brands) {
  const lower = String(text || '').toLowerCase();
  for (const b of brands) {
    if (b.id !== 'sentaient' && (lower.includes(b.id.toLowerCase()) || lower.includes(b.name.toLowerCase()))) {
      return b;
    }
  }
  return brands.find((b) => b.id === 'sentaient') || brands[0];
}

function loadRepliedIds() {
  if (!fs.existsSync(REPLIED_CACHE_PATH)) return new Set();
  try {
    const parsed = JSON.parse(fs.readFileSync(REPLIED_CACHE_PATH, 'utf-8'));
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveRepliedIds(set) {
  fs.mkdirSync(path.dirname(REPLIED_CACHE_PATH), { recursive: true });
  fs.writeFileSync(REPLIED_CACHE_PATH, JSON.stringify(Array.from(set).slice(-1000), null, 2), 'utf-8');
}

export async function runCommentResponder({
  dryRun = false,
  userOverride = null,
  limit = 10,
  apiKey = process.env.UPLOAD_POST_API_KEY,
} = {}) {
  const catalog = loadBrandCatalog();
  const profileUser = userOverride || process.env.UPLOAD_POST_USER || null;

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

  const repliedIds = loadRepliedIds();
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
    saveRepliedIds(repliedIds);
  }

  return {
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
