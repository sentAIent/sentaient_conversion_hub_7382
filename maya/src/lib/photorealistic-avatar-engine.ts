export type LiveAvatarProvider = 'studio_portrait' | 'simli' | 'heygen' | 'tavus';

export interface LiveAvatarConfig {
  provider: LiveAvatarProvider;
  faceId: string;
  byokApiKey?: string;
}

export interface LiveAvatarSessionResponse {
  ok: boolean;
  mode: 'live_stream' | 'studio_portrait';
  provider: LiveAvatarProvider;
  configured: boolean;
  sessionUrl?: string;
  sessionToken?: string;
  sessionId?: string;
  iceServers?: unknown[];
  message: string;
}

export interface LiveAvatarProviderMeta {
  id: LiveAvatarProvider;
  name: string;
  latencyLabel: string;
  costEstimate: string;
  summary: string;
}

export const LIVE_AVATAR_PROVIDERS: LiveAvatarProviderMeta[] = [
  {
    id: 'studio_portrait',
    name: 'Studio Executive Portrait',
    latencyLabel: '0ms Local',
    costEstimate: '$0 / min',
    summary: 'Built-in active-speaker executive studio stage synced to live speech audio & Gemini voice.',
  },
  {
    id: 'simli',
    name: 'Simli (3DGS WebRTC)',
    latencyLabel: '~150ms',
    costEstimate: '~$0.005–0.01 / min',
    summary: 'Modular low-latency Gaussian Splatting face stream paired with Maya Gemini LLM & neural TTS.',
  },
  {
    id: 'heygen',
    name: 'HeyGen LiveAvatar',
    latencyLabel: 'Sub-second',
    costEstimate: '~$0.09–0.19 / min',
    summary: 'Photorealistic WebRTC presenter stream with studio executives & custom digital twins.',
  },
  {
    id: 'tavus',
    name: 'Tavus CVI (Phoenix)',
    latencyLabel: 'Sub-second',
    costEstimate: '~$0.26–0.35 / min',
    summary: 'Conversational Video Interface with photorealistic executive replicas & HIPAA readiness.',
  },
];

const STORAGE_KEY = 'maya_live_avatar_config_v1';

const DEFAULT_CONFIG: LiveAvatarConfig = {
  provider: 'studio_portrait',
  faceId: '',
  byokApiKey: '',
};

export function loadLiveAvatarConfig(): LiveAvatarConfig {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_CONFIG };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw) as Partial<LiveAvatarConfig>;
    return {
      provider: parsed.provider || 'studio_portrait',
      faceId: String(parsed.faceId || ''),
      byokApiKey: String(parsed.byokApiKey || ''),
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveLiveAvatarConfig(cfg: Partial<LiveAvatarConfig>): LiveAvatarConfig {
  const next: LiveAvatarConfig = {
    ...loadLiveAvatarConfig(),
    ...cfg,
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export async function createLiveAvatarSession(params: {
  provider?: LiveAvatarProvider;
  avatarId?: string;
  faceId?: string;
  voiceId?: string;
  byokApiKey?: string;
  skipRemoteApi?: boolean;
}): Promise<LiveAvatarSessionResponse> {
  const provider: LiveAvatarProvider = params.provider || 'studio_portrait';

  if (provider === 'studio_portrait') {
    return {
      ok: true,
      mode: 'studio_portrait',
      provider,
      configured: true,
      message: 'Studio Executive Portrait stage active with real-time acoustic sync.',
    };
  }

  if (!params.skipRemoteApi && typeof fetch !== 'undefined' && typeof window !== 'undefined') {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch('/api/enterprise/live-avatar/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          avatarId: params.avatarId,
          faceId: params.faceId,
          voiceId: params.voiceId,
          byokApiKey: params.byokApiKey,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const json = (await res.json()) as LiveAvatarSessionResponse;
        if (json && typeof json === 'object') {
          return json;
        }
      }
    } catch {
      // Fall back cleanly to Studio Executive Portrait when static/offline
    }
  }

  return {
    ok: true,
    mode: 'studio_portrait',
    provider,
    configured: false,
    message:
      'Running Studio Executive Portrait mode. Add a Simli, HeyGen, or Tavus API key in Settings to stream live WebRTC photorealistic video.',
  };
}
