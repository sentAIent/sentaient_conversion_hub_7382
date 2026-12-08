const STORAGE_KEY = 'sentaient_live_avatar_config_v1';

export const WEBSITE_LIVE_AVATAR_PROVIDERS = [
  {
    id: 'studio_portrait',
    name: 'Studio Executive Portrait',
    latency: '0ms Local',
    cost: '$0 / min',
  },
  {
    id: 'simli',
    name: 'Simli (3DGS WebRTC)',
    latency: '~150ms',
    cost: '$0.005–0.01 / min',
  },
  {
    id: 'heygen',
    name: 'HeyGen LiveAvatar',
    latency: 'Sub-second',
    cost: '$0.09–0.19 / min',
  },
  {
    id: 'tavus',
    name: 'Tavus CVI (Phoenix)',
    latency: 'Sub-second',
    cost: '$0.26–0.35 / min',
  },
];

export function loadWebsiteLiveAvatarConfig() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { provider: 'studio_portrait', faceId: '', byokApiKey: '' };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { provider: 'studio_portrait', faceId: '', byokApiKey: '' };
    const parsed = JSON.parse(raw);
    return {
      provider: parsed.provider || 'studio_portrait',
      faceId: String(parsed.faceId || ''),
      byokApiKey: String(parsed.byokApiKey || ''),
    };
  } catch {
    return { provider: 'studio_portrait', faceId: '', byokApiKey: '' };
  }
}

export function saveWebsiteLiveAvatarConfig(patch) {
  const next = { ...loadWebsiteLiveAvatarConfig(), ...patch };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export async function requestWebsiteLiveAvatarSession({
  provider = 'studio_portrait',
  avatarId,
  faceId,
  byokApiKey,
} = {}) {
  if (provider === 'studio_portrait') {
    return {
      ok: true,
      mode: 'studio_portrait',
      provider,
      configured: true,
      message: 'Studio Executive Portrait stage active with acoustic sync.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('/api/enterprise/live-avatar/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, avatarId, faceId, byokApiKey }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      if (json && typeof json === 'object') return json;
    }
  } catch {
    // Graceful fallback when running standalone without Netlify Functions
  }

  return {
    ok: true,
    mode: 'studio_portrait',
    provider,
    configured: false,
    message: 'Studio Executive Portrait active. Add Simli, HeyGen, or Tavus credentials for live streaming video.',
  };
}
