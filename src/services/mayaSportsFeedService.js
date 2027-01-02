/**
 * Root SentAIent Hub / Maya Embed client for the unified Maya Sports Broadcast Network feed.
 * Fetches /.netlify/functions/maya-sports-feed with fallback to /data/maya-sports-broadcast-feed.json
 * and provides neural TTS playback (maya-tts) with Web Speech fallback.
 */

const CACHE_TTL_MS = 60_000;
let cachedFeed = null;
let cachedAtMs = 0;

export async function fetchMayaSportsFeed(options = {}) {
  const forceRefresh = Boolean(options.refresh);
  const now = Date.now();
  if (!forceRefresh && cachedFeed && now - cachedAtMs < CACHE_TTL_MS) {
    return cachedFeed;
  }

  const urls = [
    `/.netlify/functions/maya-sports-feed${forceRefresh ? '?refresh=1' : ''}`,
    '/data/maya-sports-broadcast-feed.json',
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) continue;
      const json = await res.json();
      if (json && json.redactionTier === 'public_pro' && Array.isArray(json.scheduledProductions)) {
        cachedFeed = { ...json, ok: true };
        cachedAtMs = now;
        return cachedFeed;
      }
    } catch {
      // try fallback url
    }
  }
  return null;
}

export function stopMayaSportsAudio() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export async function speakBroadcastTurnWithMayaTts(turn, options = {}) {
  const text = String(turn?.voiceScript || turn?.text || '').trim();
  const voice = String(turn?.mayaTtsVoice || 'maya').trim();
  if (!text) return false;

  try {
    const res = await fetch('/.netlify/functions/maya-tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice }),
    });
    if (res.ok) {
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('audio/')) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        return await new Promise((resolve) => {
          const audio = new Audio(url);
          audio.playbackRate = Number(options.rate || 1.0);
          audio.onended = () => {
            URL.revokeObjectURL(url);
            resolve(true);
          };
          audio.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(false);
          };
          audio.play().catch(() => {
            URL.revokeObjectURL(url);
            resolve(false);
          });
        });
      }
    }
  } catch {
    // Graceful fallback to Web Speech API
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    return await new Promise((resolve) => {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = Number(options.rate || 1.03);
        utter.pitch = 1.0;
        utter.onend = () => resolve(true);
        utter.onerror = () => resolve(false);
        window.speechSynthesis.speak(utter);
      } catch {
        resolve(false);
      }
    });
  }
  return false;
}
