/**
 * Netlify Serverless Function: Direct Multi-Platform Social Publishing Gateway
 * Supports connected OAuth/webhook dispatch (X v2, LinkedIn UGC, Icebreaker, Autopilot)
 * plus safe structured web-intent & native handoff responses for all 12 platforms.
 */
const {
  checkDistributedRateLimit,
  getClientIp,
  getSecurityHeaders,
  parseJsonBody,
  sanitizePromptInput,
  verifyBearerAuth,
} = require('./_security');

const ALLOWED_PLATFORMS = new Set([
  'icebreaker',
  'x',
  'linkedin',
  'instagram',
  'tiktok',
  'youtube',
  'facebook',
  'threads',
  'reddit',
  'pinterest',
  'whatsapp',
  'telegram',
]);

const SENTAIENT_INTERNAL_BRAND_RE =
  /sentaient|sphinx|contango|liquid|pyramid|autopilot|maya|matrix|lightspeed|legaleagle|legal|mindwave|elevate|icebreaker|interstellar|fantasyquant|fantasy/i;

function isSafeHttpUrl(url) {
  const s = String(url || '').trim();
  return /^https?:\/\//i.test(s) && s.length <= 2000;
}

function getPlatformConnectionStatus() {
  return {
    icebreaker: { connected: true, mode: process.env.ICEBREAKER_PUBLISH_WEBHOOK_URL ? 'direct_api' : 'native' },
    x: { connected: Boolean(process.env.X_ACCESS_TOKEN), mode: process.env.X_ACCESS_TOKEN ? 'direct_api' : 'composer_handoff' },
    linkedin: {
      connected: Boolean(process.env.LINKEDIN_ACCESS_TOKEN && process.env.LINKEDIN_AUTHOR_URN),
      mode: process.env.LINKEDIN_ACCESS_TOKEN && process.env.LINKEDIN_AUTHOR_URN ? 'direct_api' : 'composer_handoff',
    },
    instagram: { connected: Boolean(process.env.INSTAGRAM_ACCESS_TOKEN), mode: process.env.INSTAGRAM_ACCESS_TOKEN ? 'direct_api' : 'composer_handoff' },
    tiktok: { connected: Boolean(process.env.TIKTOK_ACCESS_TOKEN), mode: process.env.TIKTOK_ACCESS_TOKEN ? 'direct_api' : 'composer_handoff' },
    youtube: { connected: Boolean(process.env.YOUTUBE_ACCESS_TOKEN), mode: process.env.YOUTUBE_ACCESS_TOKEN ? 'direct_api' : 'composer_handoff' },
    facebook: { connected: Boolean(process.env.FACEBOOK_PAGE_TOKEN), mode: process.env.FACEBOOK_PAGE_TOKEN ? 'direct_api' : 'composer_handoff' },
    threads: { connected: Boolean(process.env.THREADS_ACCESS_TOKEN), mode: process.env.THREADS_ACCESS_TOKEN ? 'direct_api' : 'composer_handoff' },
    reddit: { connected: Boolean(process.env.REDDIT_ACCESS_TOKEN), mode: process.env.REDDIT_ACCESS_TOKEN ? 'direct_api' : 'composer_handoff' },
    pinterest: { connected: Boolean(process.env.PINTEREST_ACCESS_TOKEN), mode: process.env.PINTEREST_ACCESS_TOKEN ? 'direct_api' : 'composer_handoff' },
    whatsapp: { connected: true, mode: 'composer_handoff' },
    telegram: { connected: Boolean(process.env.TELEGRAM_BOT_TOKEN), mode: process.env.TELEGRAM_BOT_TOKEN ? 'direct_api' : 'composer_handoff' },
  };
}

function buildIntentUrl(platformId, title, caption, shareUrl) {
  const safeUrl = shareUrl || 'https://sentaient.com';
  switch (platformId) {
    case 'icebreaker':
      return `/icebreaker/create-post?title=${encodeURIComponent(title)}&body=${encodeURIComponent(caption)}`;
    case 'x':
      return `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption.slice(0, 280))}`;
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(safeUrl)}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(safeUrl)}&quote=${encodeURIComponent(caption)}`;
    case 'threads':
      return `https://www.threads.net/intent/post?text=${encodeURIComponent(caption.slice(0, 500))}`;
    case 'reddit':
      return `https://www.reddit.com/submit?url=${encodeURIComponent(safeUrl)}&title=${encodeURIComponent(title)}`;
    case 'pinterest':
      return `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(safeUrl)}&description=${encodeURIComponent(caption.slice(0, 500))}`;
    case 'whatsapp':
      return `https://wa.me/?text=${encodeURIComponent(caption)}`;
    case 'telegram':
      return `https://t.me/share/url?url=${encodeURIComponent(safeUrl)}&text=${encodeURIComponent(caption)}`;
    case 'tiktok':
      return 'https://www.tiktok.com/creator-center/upload';
    case 'instagram':
      return 'https://www.instagram.com/';
    case 'youtube':
    default:
      return 'https://studio.youtube.com/';
  }
}

async function tryDirectPublish(platformId, { title, caption, shareUrl, aestheticId, aspectRatio, visualSummary }) {
  if (platformId === 'x' && process.env.X_ACCESS_TOKEN) {
    try {
      const res = await fetch('https://api.twitter.com/2/tweets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.X_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: caption.slice(0, 280) }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        const tweetId = data?.data?.id;
        return {
          status: 'published',
          postUrl: tweetId ? `https://x.com/i/web/status/${tweetId}` : null,
        };
      }
    } catch {
      // fall through cleanly to composer handoff
    }
  }

  if (platformId === 'linkedin' && process.env.LINKEDIN_ACCESS_TOKEN && process.env.LINKEDIN_AUTHOR_URN) {
    try {
      const res = await fetch('https://api.linkedin.com/v2/ugcPosts', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.LINKEDIN_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
          'X-Restli-Protocol-Version': '2.0.0',
        },
        body: JSON.stringify({
          author: process.env.LINKEDIN_AUTHOR_URN,
          lifecycleState: 'PUBLISHED',
          specificContent: {
            'com.linkedin.ugc.ShareContent': {
              shareCommentary: { text: caption.slice(0, 2800) },
              shareMediaCategory: 'NONE',
            },
          },
          visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
        }),
      });
      if (res.ok) {
        return { status: 'published', postUrl: 'https://www.linkedin.com/feed/' };
      }
    } catch {
      // fall through
    }
  }

  if (platformId === 'icebreaker' && process.env.ICEBREAKER_PUBLISH_WEBHOOK_URL) {
    try {
      const res = await fetch(process.env.ICEBREAKER_PUBLISH_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.ICEBREAKER_API_SECRET ? { 'X-Icebreaker-Secret': process.env.ICEBREAKER_API_SECRET } : {}),
        },
        body: JSON.stringify({ title, caption, shareUrl, aestheticId, aspectRatio, visualSummary }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        return { status: 'published', postUrl: data?.postUrl || '/icebreaker' };
      }
    } catch {
      // fall through
    }
  }

  return null;
}

exports.handler = async (event) => {
  const secHeaders = getSecurityHeaders(event, { allowPublicEmbeds: true, methods: 'GET, POST, OPTIONS' });

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: secHeaders, body: '' };
  }

  if (event.httpMethod === 'GET') {
    return {
      statusCode: 200,
      headers: secHeaders,
      body: JSON.stringify({
        ok: true,
        platforms: getPlatformConnectionStatus(),
      }),
    };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: secHeaders, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
  }

  const clientIp = getClientIp(event);
  const preAuth = await verifyBearerAuth(event);
  const rl = await checkDistributedRateLimit(`social-publish:${preAuth.uid || clientIp}`, {
    maxRequests: 25,
    windowMs: 60_000,
    tier: preAuth.isAdmin ? 'Admin' : preAuth.authenticated ? 'Pro Stack' : 'Explorer',
  });
  if (!rl.allowed) {
    return {
      statusCode: 429,
      headers: { ...secHeaders, 'Retry-After': String(rl.retryAfterSec) },
      body: JSON.stringify({ ok: false, error: 'Rate limit exceeded. Try again shortly.' }),
    };
  }

  const parsed = parseJsonBody(event, 128_000);
  if (!parsed.ok) {
    return { statusCode: parsed.statusCode, headers: secHeaders, body: JSON.stringify({ ok: false, error: parsed.error }) };
  }

  const body = parsed.data || {};
  const requestedPlatforms = Array.isArray(body.platforms)
    ? Array.from(new Set(body.platforms.map((p) => String(p).toLowerCase()).filter((p) => ALLOWED_PLATFORMS.has(p))))
    : [];

  if (requestedPlatforms.length === 0) {
    return {
      statusCode: 400,
      headers: secHeaders,
      body: JSON.stringify({ ok: false, error: 'Provide at least one valid social platform id.' }),
    };
  }

  const title = sanitizePromptInput(String(body.title || 'Maya AI Video Recap'), 140);
  const brandName = sanitizePromptInput(String(body.brandName || ''), 80);
  const brandKey = brandName.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!preAuth.isAdmin && brandKey && SENTAIENT_INTERNAL_BRAND_RE.test(brandKey)) {
    return {
      statusCode: 403,
      headers: secHeaders,
      body: JSON.stringify({
        ok: false,
        adminRequired: true,
        error: 'Admin access required to publish for SentAIent brands.',
      }),
    };
  }
  const shareUrl = isSafeHttpUrl(body.shareUrl) ? String(body.shareUrl).trim() : 'https://sentaient.com';
  const aestheticId = sanitizePromptInput(String(body.aestheticId || 'cyber_keynote'), 40);
  const aspectRatio = ['9:16', '16:9', '1:1'].includes(body.aspectRatio) ? body.aspectRatio : '16:9';
  const rawCaptions = body.captions && typeof body.captions === 'object' ? body.captions : {};
  const visualSummary = Array.isArray(body.visualSummary) ? body.visualSummary.slice(0, 8) : [];

  const results = [];
  for (const platformId of requestedPlatforms) {
    const caption = sanitizePromptInput(String(rawCaptions[platformId] || title), 4000);
    // Only SentAIent admins may invoke server-side direct social API tokens
    const direct = preAuth.isAdmin
      ? await tryDirectPublish(platformId, {
          title,
          caption,
          shareUrl,
          aestheticId,
          aspectRatio,
          visualSummary,
        })
      : null;
    results.push({
      platformId,
      status: direct?.status || (platformId === 'icebreaker' ? 'icebreaker_ready' : 'composer_handoff'),
      postUrl: direct?.postUrl || null,
      intentUrl: buildIntentUrl(platformId, title, caption, shareUrl),
      caption,
    });
  }

  return {
    statusCode: 200,
    headers: secHeaders,
    body: JSON.stringify({
      ok: true,
      publishedCount: results.filter((r) => r.status === 'published').length,
      results,
    }),
  };
};
