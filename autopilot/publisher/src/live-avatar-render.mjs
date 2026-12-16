import fs from 'fs';
import { renderLocal3dLipSyncAvatar } from './avatar-3d-renderer.mjs';

const POLL_INTERVAL_MS = 4000;
const MAX_POLL_ATTEMPTS = 35;

async function fetchJson(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort('live_avatar_timeout'), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, error: err?.message || String(err), data: null };
  } finally {
    clearTimeout(timer);
  }
}

async function downloadFile(url, outPath) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed downloading rendered avatar video (${res.status})`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
  return outPath;
}

async function renderHeyGenVideo({ scriptText, aspectRatio, outPath, env }) {
  const apiKey = env.HEYGEN_API_KEY;
  const avatarId = env.HEYGEN_AVATAR_ID || '';
  if (!apiKey || !avatarId || /^(your_|placeholder)/i.test(apiKey)) return null;

  const dimension = aspectRatio === '16:9' ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 };
  const create = await fetchJson('https://api.heygen.com/v2/video/generate', {
    method: 'POST',
    headers: {
      'X-Api-Key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      dimension,
      video_inputs: [
        {
          character: { type: 'avatar', avatar_id: avatarId, avatar_style: 'normal' },
          voice: {
            type: 'text',
            input_text: scriptText,
            ...(env.HEYGEN_VOICE_ID ? { voice_id: env.HEYGEN_VOICE_ID } : {}),
          },
        },
      ],
    }),
  });

  const videoId = create?.data?.data?.video_id;
  if (!create.ok || !videoId) return null;

  for (let i = 0; i < MAX_POLL_ATTEMPTS; i += 1) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    const status = await fetchJson(
      `https://api.heygen.com/v1/video_status.get?video_id=${encodeURIComponent(videoId)}`,
      { headers: { 'X-Api-Key': apiKey } }
    );
    const state = status?.data?.data?.status;
    const videoUrl = status?.data?.data?.video_url;
    if (state === 'completed' && videoUrl) {
      await downloadFile(videoUrl, outPath);
      return { rendered: true, provider: 'heygen_lipsync', videoPath: outPath, externalId: videoId };
    }
    if (state === 'failed') return null;
  }
  return null;
}

async function renderTavusVideo({ scriptText, brand, outPath, env }) {
  const apiKey = env.TAVUS_API_KEY;
  const replicaId = env.TAVUS_REPLICA_ID || '';
  if (!apiKey || !replicaId || /^(your_|placeholder)/i.test(apiKey)) return null;

  const create = await fetchJson('https://tavusapi.com/v2/videos', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      replica_id: replicaId,
      script: scriptText,
      video_name: `autopilot_${brand?.id || 'sentaient'}_${Date.now()}`,
    }),
  });

  const videoId = create?.data?.video_id;
  if (!create.ok || !videoId) return null;

  for (let i = 0; i < MAX_POLL_ATTEMPTS; i += 1) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    const status = await fetchJson(`https://tavusapi.com/v2/videos/${encodeURIComponent(videoId)}`, {
      headers: { 'x-api-key': apiKey },
    });
    const state = status?.data?.status;
    const downloadUrl = status?.data?.download_url;
    if ((state === 'ready' || state === 'completed') && downloadUrl) {
      await downloadFile(downloadUrl, outPath);
      return { rendered: true, provider: 'tavus_lipsync', videoPath: outPath, externalId: videoId };
    }
    if (state === 'error' || state === 'failed') return null;
  }
  return null;
}

/**
 * Attempts real lip-synced avatar synthesis:
 * 1) Paid cloud HeyGen / Tavus when API + avatar IDs are explicitly configured
 * 2) Free local Three.js GLB WebGL lip-sync renderer (`local_3d_lipsync`) driven by PCM speech alignment
 * 3) Graceful studio_portrait fallback if headless WebGL is unavailable
 */
export async function renderPhotorealisticAvatarVideo({
  scriptText,
  audioPath = null,
  durationSec = 12,
  avatar = null,
  brand,
  aspectRatio = '9:16',
  outPath,
  local3dOutPath = null,
  timelineOutPath = null,
  enableLocal3d = true,
  env = process.env,
}) {
  const heygen = await renderHeyGenVideo({ scriptText, aspectRatio, outPath, env }).catch(() => null);
  if (heygen?.rendered) return { ...heygen, isFullFrame: true };

  const tavus = await renderTavusVideo({ scriptText, brand, outPath, env }).catch(() => null);
  if (tavus?.rendered) return { ...tavus, isFullFrame: true };

  if (enableLocal3d && local3dOutPath) {
    const local3d = await renderLocal3dLipSyncAvatar({
      avatar,
      brand,
      text: scriptText,
      audioPath,
      durationSec,
      width: 580,
      height: 660,
      fps: 30,
      outPath: local3dOutPath,
      timelineOutPath,
    }).catch((err) => ({ rendered: false, provider: 'studio_portrait', reason: err?.message || String(err) }));

    if (local3d?.rendered) {
      return {
        ...local3d,
        isFullFrame: false,
        avatarVideoPath: local3d.videoPath,
      };
    }
  }

  return {
    rendered: false,
    isFullFrame: false,
    provider: 'studio_portrait',
    simliConfigured: Boolean(env.SIMLI_API_KEY && !/^(your_|placeholder)/i.test(env.SIMLI_API_KEY)),
    videoPath: null,
  };
}
