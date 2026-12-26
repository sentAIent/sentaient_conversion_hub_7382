import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from './env.mjs';

export const SOCIAL_PROFILE_CAPABILITIES = {
  telegram: {
    id: 'telegram',
    label: 'Telegram',
    canEditBio: true,
    canEditAvatar: true,
    canEditTitle: true,
    canEditBanner: false,
    apiMode: 'direct_api',
    bioMaxChars: 255,
    note: 'Full official API support (setChatDescription, setChatPhoto, setChatTitle) anywhere the bot is Admin.',
    editUrl: 'https://web.telegram.org/',
  },
  bluesky: {
    id: 'bluesky',
    label: 'Bluesky',
    canEditBio: true,
    canEditAvatar: true,
    canEditTitle: true,
    canEditBanner: true,
    apiMode: 'direct_api',
    bioMaxChars: 256,
    note: 'Full AT Protocol support (displayName, description, avatar, banner via uploadBlob + app.bsky.actor.profile).',
    editUrl: 'https://bsky.app/settings',
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook Page',
    canEditBio: false,
    canEditAvatar: true,
    canEditTitle: false,
    canEditBanner: false,
    apiMode: 'partial_api',
    bioMaxChars: 101,
    note: 'Official Graph API updates Page profile picture (POST /{page-id}/picture); Page bio/intro edits are restricted to Meta Business Suite.',
    editUrl: 'https://business.facebook.com/latest/settings/',
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    canEditBio: true,
    canEditAvatar: false,
    canEditTitle: false,
    canEditBanner: true,
    apiMode: 'partial_api',
    bioMaxChars: 1000,
    note: 'YouTube Data API v3 updates channel description (bio) and 2560x1440 banner. Channel avatar follows the Google Account.',
    editUrl: 'https://studio.youtube.com/channel/editing/profile',
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    canEditBio: false,
    canEditAvatar: false,
    canEditTitle: false,
    canEditBanner: false,
    apiMode: 'copy_kit',
    bioMaxChars: 150,
    note: 'Instagram Graph API is read-only for biography and profile_picture_url. Use 1-click Copy Bio + Logo Kit.',
    editUrl: 'https://www.instagram.com/accounts/edit/',
  },
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    canEditBio: false,
    canEditAvatar: false,
    canEditTitle: false,
    canEditBanner: false,
    apiMode: 'copy_kit',
    bioMaxChars: 220,
    note: 'Standard LinkedIn OAuth (w_member_social) cannot edit headline, bio, or logo. Use 1-click Copy Bio + Logo Kit.',
    editUrl: 'https://www.linkedin.com/in/me/',
  },
  x: {
    id: 'x',
    label: 'X (Twitter)',
    canEditBio: false,
    canEditAvatar: false,
    canEditTitle: false,
    canEditBanner: false,
    apiMode: 'copy_kit',
    bioMaxChars: 160,
    note: 'X API v2 has no profile bio or avatar write endpoint on standard tiers. Use 1-click Copy Bio + Logo Kit.',
    editUrl: 'https://x.com/settings/profile',
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    canEditBio: false,
    canEditAvatar: false,
    canEditTitle: false,
    canEditBanner: false,
    apiMode: 'copy_kit',
    bioMaxChars: 80,
    note: 'TikTok Display / Content Posting APIs are read-only for bio_description and avatar_url. Use 1-click Copy Bio + Logo Kit.',
    editUrl: 'https://www.tiktok.com/setting',
  },
};

export function trimBioToLimit(text, maxChars) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!maxChars || clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars).trimEnd();
  const lastSpace = sliced.lastIndexOf(' ');
  const candidate = lastSpace >= Math.floor(maxChars * 0.65) ? sliced.slice(0, lastSpace) : sliced;
  return candidate.replace(/[,;:\-–—\s]+$/, '').trim();
}

export function buildProfileWebsiteUrl(baseUrl, platform = 'social') {
  const raw = String(baseUrl || 'https://sentaient.com').trim();
  if (!/^https?:\/\//i.test(raw)) return 'https://sentaient.com';
  try {
    const u = new URL(raw);
    if (!u.searchParams.has('utm_source')) u.searchParams.set('utm_source', platform);
    if (!u.searchParams.has('utm_medium')) u.searchParams.set('utm_medium', 'profile_bio');
    return u.toString();
  } catch {
    return raw;
  }
}

export function buildBrandProfileKit(brandProfile = {}, brandAccountsEntry = {}) {
  const id = String(brandProfile.id || 'sentaient').trim().toLowerCase();
  const name = String(brandProfile.name || id).trim();
  const category = String(brandProfile.category || 'AI Software').trim();
  const webUrl = String(brandProfile.webUrl || 'https://sentaient.com').trim();
  const shortHost = webUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const primaryFact = Array.isArray(brandProfile.approvedFacts) && brandProfile.approvedFacts[0]
    ? String(brandProfile.approvedFacts[0]).trim()
    : `${name} — ${category} by SentAIent.`;
  const voiceHint = String(brandProfile.voiceGuidelines || '').trim();
  const initialLogo = brandProfile.assets?.logoAsset || 'public/sentaient_logo_final.png';
  const rawLogo = /(?:^|\/)(?:contango_quant_logo|contango_logo)\.png$/i.test(String(initialLogo))
    ? 'public/assets/images/contango_quant_logo_new.png'
    : initialLogo;
  const logoPath = String(rawLogo).startsWith('/') ? rawLogo : `/${String(rawLogo).replace(/^public\//, '')}`;
  const handles = Array.isArray(brandAccountsEntry?.handles) ? brandAccountsEntry.handles : [];

  const baseBioFull = `${name} • ${primaryFact}${voiceHint ? ` ${voiceHint}` : ''} ${shortHost}`.trim();
  const bios = {};
  for (const [plat, cap] of Object.entries(SOCIAL_PROFILE_CAPABILITIES)) {
    let seed = baseBioFull;
    if (plat === 'tiktok') {
      seed = `${name}: ${category}. ${shortHost}`;
    } else if (plat === 'instagram') {
      seed = `${name} | ${category}\n${trimBioToLimit(primaryFact, 90)}\n${shortHost}`;
      bios[plat] = seed.length <= cap.bioMaxChars ? seed : trimBioToLimit(`${name} | ${primaryFact} ${shortHost}`, cap.bioMaxChars);
      continue;
    } else if (plat === 'youtube') {
      seed = `${name} — Official channel by SentAIent.\n\n${primaryFact}${voiceHint ? `\n\n${voiceHint}` : ''}\n\nExplore more: ${webUrl}`;
      bios[plat] = seed.slice(0, cap.bioMaxChars);
      continue;
    }
    bios[plat] = trimBioToLimit(seed, cap.bioMaxChars);
  }

  return {
    brandId: id,
    displayName: name,
    category,
    webUrl,
    logoPath,
    logoAsset: rawLogo,
    handles,
    instagramAccountIds: Array.isArray(brandAccountsEntry?.instagramAccountIds) ? brandAccountsEntry.instagramAccountIds : [],
    bios,
    updatedAt: new Date().toISOString(),
  };
}

function readLocalLogoBuffer(logoPath) {
  if (!logoPath) return null;
  const rel = String(logoPath).replace(/^\/+/, '');
  const candidates = [
    path.resolve(REPO_ROOT, rel),
    path.resolve(REPO_ROOT, 'public', rel),
  ];
  for (const fp of candidates) {
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      return { buffer: fs.readFileSync(fp), filePath: fp, mimeType: fp.endsWith('.png') ? 'image/png' : 'image/jpeg' };
    }
  }
  return null;
}

export async function syncTelegramProfile({ chatId, title, bio, logoPath, logoBuffer, botToken, fetchImpl = fetch } = {}) {
  if (!botToken || !chatId) {
    return {
      ok: false,
      platform: 'telegram',
      status: 'not_configured',
      updatedFields: [],
      detail: 'TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured.',
    };
  }
  const base = `https://api.telegram.org/bot${botToken}`;
  const updatedFields = [];
  const errors = [];

  if (bio) {
    try {
      const res = await fetchImpl(`${base}/setChatDescription`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, description: trimBioToLimit(bio, 255) }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok !== false) updatedFields.push('bio');
      else errors.push(`bio: ${json.description || `HTTP ${res.status}`}`);
    } catch (err) {
      errors.push(`bio: ${err.message}`);
    }
  }

  if (title) {
    try {
      const res = await fetchImpl(`${base}/setChatTitle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, title: String(title).trim().slice(0, 128) }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok !== false) updatedFields.push('title');
      else errors.push(`title: ${json.description || `HTTP ${res.status}`}`);
    } catch (err) {
      errors.push(`title: ${err.message}`);
    }
  }

  const resolvedLogo = logoBuffer
    ? { buffer: logoBuffer, mimeType: 'image/png', filePath: 'logo.png' }
    : readLocalLogoBuffer(logoPath);
  if (resolvedLogo?.buffer) {
    try {
      const form = new FormData();
      form.append('chat_id', String(chatId));
      form.append('photo', new Blob([resolvedLogo.buffer], { type: resolvedLogo.mimeType }), path.basename(resolvedLogo.filePath));
      const res = await fetchImpl(`${base}/setChatPhoto`, { method: 'POST', body: form });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok !== false) updatedFields.push('avatar');
      else errors.push(`avatar: ${json.description || `HTTP ${res.status}`}`);
    } catch (err) {
      errors.push(`avatar: ${err.message}`);
    }
  }

  return {
    ok: updatedFields.length > 0 && errors.length === 0,
    platform: 'telegram',
    status: updatedFields.length > 0 ? (errors.length === 0 ? 'synced' : 'partial') : 'error',
    updatedFields,
    detail: errors.length ? errors.join('; ') : `Updated ${updatedFields.join(', ')}.`,
  };
}

export async function syncFacebookPagePicture({ pageId, pageAccessToken, logoUrl, fetchImpl = fetch } = {}) {
  if (!pageId || !pageAccessToken) {
    return {
      ok: false,
      platform: 'facebook',
      status: 'not_configured',
      updatedFields: [],
      detail: 'FACEBOOK_PAGE_ID or META_PAGE_ACCESS_TOKEN not configured.',
    };
  }
  if (!logoUrl || !/^https?:\/\//i.test(logoUrl)) {
    return {
      ok: false,
      platform: 'facebook',
      status: 'invalid_input',
      updatedFields: [],
      detail: 'A public HTTPS logo URL is required for Facebook Page picture updates.',
    };
  }
  try {
    const params = new URLSearchParams({
      picture: logoUrl,
      access_token: pageAccessToken,
    });
    const res = await fetchImpl(`https://graph.facebook.com/v22.0/${encodeURIComponent(pageId)}/picture?${params.toString()}`, {
      method: 'POST',
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && !json.error) {
      return {
        ok: true,
        platform: 'facebook',
        status: 'synced',
        updatedFields: ['avatar'],
        detail: 'Updated Facebook Page profile picture via Graph API. Note: Page bio/intro edits require Meta Business Suite.',
      };
    }
    return {
      ok: false,
      platform: 'facebook',
      status: 'error',
      updatedFields: [],
      detail: json?.error?.message || `HTTP ${res.status}`,
    };
  } catch (err) {
    return { ok: false, platform: 'facebook', status: 'error', updatedFields: [], detail: err.message };
  }
}

export async function syncBlueskyProfile({ handle, appPassword, displayName, bio, logoBuffer, logoMime = 'image/png', fetchImpl = fetch } = {}) {
  if (!handle || !appPassword) {
    return {
      ok: false,
      platform: 'bluesky',
      status: 'not_configured',
      updatedFields: [],
      detail: 'BLUESKY_HANDLE or BLUESKY_APP_PASSWORD not configured.',
    };
  }
  try {
    const sessRes = await fetchImpl('https://bsky.social/xrpc/com.atproto.server.createSession', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: handle, password: appPassword }),
    });
    const sess = await sessRes.json().catch(() => ({}));
    if (!sessRes.ok || !sess.accessJwt || !sess.did) {
      return { ok: false, platform: 'bluesky', status: 'error', updatedFields: [], detail: sess.message || `Auth HTTP ${sessRes.status}` };
    }
    const headers = { Authorization: `Bearer ${sess.accessJwt}`, 'Content-Type': 'application/json' };
    let existing = {};
    const getRes = await fetchImpl(
      `https://bsky.social/xrpc/com.atproto.repo.getRecord?repo=${encodeURIComponent(sess.did)}&collection=app.bsky.actor.profile&rkey=self`,
      { headers: { Authorization: `Bearer ${sess.accessJwt}` } }
    );
    if (getRes.ok) {
      const gJson = await getRes.json().catch(() => ({}));
      existing = gJson?.value || {};
    }

    const updatedFields = [];
    const nextRecord = { $type: 'app.bsky.actor.profile', ...existing };
    if (displayName) {
      nextRecord.displayName = String(displayName).trim().slice(0, 64);
      updatedFields.push('title');
    }
    if (bio) {
      nextRecord.description = trimBioToLimit(bio, 256);
      updatedFields.push('bio');
    }
    if (logoBuffer) {
      const blobRes = await fetchImpl('https://bsky.social/xrpc/com.atproto.repo.uploadBlob', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sess.accessJwt}`, 'Content-Type': logoMime },
        body: logoBuffer,
      });
      const blobJson = await blobRes.json().catch(() => ({}));
      if (blobRes.ok && blobJson?.blob) {
        nextRecord.avatar = blobJson.blob;
        updatedFields.push('avatar');
      }
    }

    const putRes = await fetchImpl('https://bsky.social/xrpc/com.atproto.repo.putRecord', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        repo: sess.did,
        collection: 'app.bsky.actor.profile',
        rkey: 'self',
        record: nextRecord,
      }),
    });
    const putJson = await putRes.json().catch(() => ({}));
    if (putRes.ok && !putJson.error) {
      return {
        ok: true,
        platform: 'bluesky',
        status: 'synced',
        updatedFields,
        detail: `Updated ${updatedFields.join(', ')} on @${handle}.`,
      };
    }
    return { ok: false, platform: 'bluesky', status: 'error', updatedFields: [], detail: putJson.message || `putRecord HTTP ${putRes.status}` };
  } catch (err) {
    return { ok: false, platform: 'bluesky', status: 'error', updatedFields: [], detail: err.message };
  }
}

export async function syncYouTubeChannelBranding({ clientId, clientSecret, refreshToken, bio, fetchImpl = fetch } = {}) {
  if (!clientId || !clientSecret || !refreshToken) {
    return {
      ok: false,
      platform: 'youtube',
      status: 'not_configured',
      updatedFields: [],
      detail: 'YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET / YOUTUBE_REFRESH_TOKEN not configured.',
    };
  }
  try {
    const tokRes = await fetchImpl('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    const tok = await tokRes.json().catch(() => ({}));
    if (!tokRes.ok || !tok.access_token) {
      return { ok: false, platform: 'youtube', status: 'error', updatedFields: [], detail: tok.error_description || `Token HTTP ${tokRes.status}` };
    }
    const authHeaders = { Authorization: `Bearer ${tok.access_token}`, 'Content-Type': 'application/json' };
    const chRes = await fetchImpl('https://www.googleapis.com/youtube/v3/channels?part=id,snippet,brandingSettings&mine=true', {
      headers: { Authorization: `Bearer ${tok.access_token}` },
    });
    const chJson = await chRes.json().catch(() => ({}));
    const channel = chJson?.items?.[0];
    if (!chRes.ok || !channel?.id) {
      return { ok: false, platform: 'youtube', status: 'error', updatedFields: [], detail: chJson?.error?.message || 'Unable to resolve YouTube channel ID.' };
    }
    const description = String(bio || '').trim().slice(0, 1000);
    const updRes = await fetchImpl('https://www.googleapis.com/youtube/v3/channels?part=brandingSettings', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        id: channel.id,
        brandingSettings: {
          channel: {
            ...(channel.brandingSettings?.channel || {}),
            description,
          },
        },
      }),
    });
    const updJson = await updRes.json().catch(() => ({}));
    if (updRes.ok && !updJson.error) {
      return {
        ok: true,
        platform: 'youtube',
        status: 'synced',
        updatedFields: ['bio'],
        detail: 'Updated YouTube channel description (bio). Note: channel avatar is managed via Google Account.',
      };
    }
    return { ok: false, platform: 'youtube', status: 'error', updatedFields: [], detail: updJson?.error?.message || `Update HTTP ${updRes.status}` };
  } catch (err) {
    return { ok: false, platform: 'youtube', status: 'error', updatedFields: [], detail: err.message };
  }
}

export async function syncBrandSocialProfiles({ kit, platforms = ['telegram', 'facebook', 'bluesky', 'youtube'], env = process.env, fetchImpl = fetch } = {}) {
  const results = [];
  const logoPublicUrl = kit?.logoPath
    ? (String(kit.logoPath).startsWith('http') ? kit.logoPath : `https://sentaient.com/${String(kit.logoPath).replace(/^\/+/, '')}`)
    : 'https://sentaient.com/sentaient_logo_final.png';
  const localLogo = readLocalLogoBuffer(kit?.logoPath);

  for (const rawPlat of platforms) {
    const plat = String(rawPlat || '').toLowerCase();
    const cap = SOCIAL_PROFILE_CAPABILITIES[plat];
    if (!cap) continue;
    if (cap.apiMode === 'copy_kit') {
      results.push({
        ok: false,
        platform: plat,
        status: 'manual_copy_kit',
        updatedFields: [],
        detail: cap.note,
        editUrl: cap.editUrl,
      });
      continue;
    }
    if (plat === 'telegram') {
      results.push(await syncTelegramProfile({
        chatId: env.TELEGRAM_CHAT_ID,
        title: kit.displayName,
        bio: kit.bios?.telegram,
        logoPath: kit.logoPath,
        logoBuffer: localLogo?.buffer || null,
        botToken: env.TELEGRAM_BOT_TOKEN,
        fetchImpl,
      }));
    } else if (plat === 'facebook') {
      results.push(await syncFacebookPagePicture({
        pageId: env.FACEBOOK_PAGE_ID,
        pageAccessToken: env.META_PAGE_ACCESS_TOKEN,
        logoUrl: logoPublicUrl,
        fetchImpl,
      }));
    } else if (plat === 'bluesky') {
      results.push(await syncBlueskyProfile({
        handle: env.BLUESKY_HANDLE,
        appPassword: env.BLUESKY_APP_PASSWORD,
        displayName: kit.displayName,
        bio: kit.bios?.bluesky,
        logoBuffer: localLogo?.buffer || null,
        logoMime: localLogo?.mimeType || 'image/png',
        fetchImpl,
      }));
    } else if (plat === 'youtube') {
      results.push(await syncYouTubeChannelBranding({
        clientId: env.YOUTUBE_CLIENT_ID,
        clientSecret: env.YOUTUBE_CLIENT_SECRET,
        refreshToken: env.YOUTUBE_REFRESH_TOKEN,
        bio: kit.bios?.youtube,
        fetchImpl,
      }));
    }
  }
  return results;
}
