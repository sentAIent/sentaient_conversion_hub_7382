import { apiUrl } from '../config/api.js';

const MAX_CACHE_ENTRIES = 25;
const FETCH_TIMEOUT_MS = 25000;

const clipCache = new Map();
let activeController = null;
let activeAudio = null;
let playbackToken = 0;

function cacheGet(key) {
  if (!clipCache.has(key)) return null;
  const val = clipCache.get(key);
  clipCache.delete(key);
  clipCache.set(key, val);
  return val;
}

function cacheSet(key, audioDataUri) {
  if (!audioDataUri) return;
  if (clipCache.has(key)) clipCache.delete(key);
  clipCache.set(key, audioDataUri);
  if (clipCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = clipCache.keys().next().value;
    clipCache.delete(oldestKey);
  }
}

export function clearNeuralVoiceCache() {
  clipCache.clear();
}

export function stopNeuralVoice() {
  playbackToken += 1;
  if (activeController) {
    try {
      activeController.abort();
    } catch {
      // Ignore abort errors on cleanup
    }
    activeController = null;
  }
  if (activeAudio) {
    try {
      activeAudio.onplay = null;
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      if ('src' in activeAudio) activeAudio.src = '';
    } catch {
      // Ignore audio teardown errors
    }
    activeAudio = null;
  }
}

function playDataUri(audioDataUri, { volume = 1, onStart, onEnd, onError, token, AudioCtor }) {
  const Ctor = AudioCtor || (typeof Audio !== 'undefined' ? Audio : null);
  if (!Ctor) {
    onEnd?.();
    return { ok: false, reason: 'no_audio_ctor' };
  }
  const safeVolume = Math.max(0, Math.min(1, Number.isFinite(Number(volume)) ? Number(volume) : 1));
  const audio = new Ctor(audioDataUri);
  audio.volume = safeVolume;
  activeAudio = audio;

  audio.onplay = () => {
    if (token === playbackToken) onStart?.();
  };
  audio.onended = () => {
    if (activeAudio === audio) activeAudio = null;
    if (token === playbackToken) onEnd?.();
  };
  audio.onerror = (err) => {
    if (activeAudio === audio) activeAudio = null;
    if (token === playbackToken) {
      onError?.(err);
      onEnd?.();
    }
  };

  try {
    const playPromise = audio.play?.();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        if (activeAudio === audio) activeAudio = null;
        if (token === playbackToken) {
          onError?.(err);
          onEnd?.();
        }
      });
    }
    return { ok: true, played: true };
  } catch (err) {
    if (activeAudio === audio) activeAudio = null;
    if (token === playbackToken) {
      onError?.(err);
      onEnd?.();
    }
    return { ok: false, reason: 'play_failed' };
  }
}

/**
 * Plays natural neural speech via /api/maya-speech (with fallback to
 * /.netlify/functions/maya-speech on HTTP 404). Never falls back to robotic
 * browser speechSynthesis.
 */
export async function speakNeuralVoice(
  text,
  {
    voiceName = 'Aoede',
    stylePrompt = '',
    volume = 1,
    onStart,
    onEnd,
    onError,
    fetchImpl = globalThis.fetch,
    AudioCtor,
  } = {}
) {
  stopNeuralVoice();
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    onEnd?.();
    return { ok: false, reason: 'empty' };
  }

  const token = playbackToken;
  const cacheKey = `${voiceName}|${stylePrompt}|${trimmed}`;
  const cachedUri = cacheGet(cacheKey);
  if (cachedUri) {
    const playRes = playDataUri(cachedUri, { volume, onStart, onEnd, onError, token, AudioCtor });
    return { ...playRes, cached: true };
  }

  if (typeof fetchImpl !== 'function') {
    onError?.(new Error('Fetch unavailable'));
    onEnd?.();
    return { ok: false, reason: 'no_fetch' };
  }

  const controller = new AbortController();
  activeController = controller;
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const payload = JSON.stringify({ text: trimmed, voiceName, stylePrompt });
    const reqInit = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      signal: controller.signal,
    };

    let res = await fetchImpl(apiUrl('/api/maya-speech'), reqInit);
    if (res && res.status === 404) {
      res = await fetchImpl(apiUrl('/.netlify/functions/maya-speech'), reqInit);
    }
    if (token !== playbackToken) {
      return { ok: false, reason: 'aborted' };
    }
    if (!res || !res.ok) {
      const err = new Error(`Neural voice HTTP ${res ? res.status : 0}`);
      onError?.(err);
      onEnd?.();
      return { ok: false, reason: 'http_error' };
    }

    const data = await res.json().catch(() => null);
    const audioDataUri = data?.audioDataUri;
    if (!audioDataUri) {
      const err = new Error(data?.error || 'Neural voice returned no audio');
      onError?.(err);
      onEnd?.();
      return { ok: false, reason: 'no_audio' };
    }

    cacheSet(cacheKey, audioDataUri);
    const playRes = playDataUri(audioDataUri, { volume, onStart, onEnd, onError, token, AudioCtor });
    return { ...playRes, cached: false, provider: data?.provider || 'gemini_tts' };
  } catch (err) {
    if (err?.name === 'AbortError' || token !== playbackToken) {
      if (token === playbackToken) onEnd?.();
      return { ok: false, reason: 'aborted' };
    }
    onError?.(err);
    onEnd?.();
    return { ok: false, reason: 'network_error' };
  } finally {
    clearTimeout(timer);
    if (activeController === controller) activeController = null;
  }
}
