export const MINDWAVE_EMBED_EVENTS_STORAGE_KEY = 'sentaient_mindwave_embed_events_v1';
const MAX_LOCAL_EVENTS = 500;
const HEARTBEAT_INTERVAL_MS = 30000;

function safeHostname(originOrUrl) {
  const raw = String(originOrUrl || '').trim();
  if (!raw || raw === 'unknown') return 'unknown';
  try {
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return raw.replace(/^https?:\/\//i, '').split('/')[0].toLowerCase() || 'unknown';
  }
}

function detectDeviceType() {
  if (typeof window === 'undefined') return 'Desktop';
  const w = window.innerWidth || 0;
  if (w > 0 && w < 640) return 'Mobile';
  if (w > 0 && w < 1024) return 'Tablet';
  return 'Desktop';
}

function getOrCreateStorageId(storage, key, prefix) {
  if (!storage) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
  try {
    const existing = storage.getItem(key);
    if (existing) return existing;
    const created = `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    storage.setItem(key, created);
    return created;
  } catch {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function persistLocalEvent(storage, event) {
  if (!storage) return;
  try {
    const existing = safeJsonParse(storage.getItem(MINDWAVE_EMBED_EVENTS_STORAGE_KEY), []);
    const list = Array.isArray(existing) ? existing : [];
    const next = [event, ...list].slice(0, MAX_LOCAL_EVENTS);
    storage.setItem(MINDWAVE_EMBED_EVENTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadLocalMindWaveEmbedEvents(storageOverride = null) {
  const storage =
    storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!storage) return [];
  try {
    const parsed = safeJsonParse(storage.getItem(MINDWAVE_EMBED_EVENTS_STORAGE_KEY), []);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function resolveEmbedSourceLabel(source) {
  switch (String(source || '').toLowerCase()) {
    case 'sentaient_site':
      return 'sentAIent.com';
    case 'standalone_studio':
      return 'Embed Studio';
    case 'first_party_embed':
      return '1st-Party App';
    case 'external_embed':
      return 'External Site';
    default:
      return source || 'Unknown';
  }
}

/**
 * Creates a persistent analytics tracker for the embeddable MindWave widget.
 * Tracks impressions/loads, window mode transitions, presets, visuals,
 * soundscapes, sliders (debounced), timers, snippet copies, and exact listen duration.
 */
export function createMindWaveAnalyticsTracker(options = {}) {
  const win = typeof window !== 'undefined' ? window : null;
  const doc = typeof document !== 'undefined' ? document : null;
  const localStore = options.localStorage || (typeof localStorage !== 'undefined' ? localStorage : null);
  const sessionStore =
    options.sessionStorage || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
  const fetchFn = options.fetchFn || (typeof fetch === 'function' ? fetch : null);
  const sendBeaconFn =
    options.sendBeaconFn ||
    (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function'
      ? (url, data) => navigator.sendBeacon(url, data)
      : null);
  const gtagFn = options.gtagFn || (win && typeof win.gtag === 'function' ? win.gtag : null);
  const nowFn = options.nowFn || (() => Date.now());
  const setTimer = options.setIntervalFn || (typeof setInterval === 'function' ? setInterval : null);
  const clearTimer = options.clearIntervalFn || (typeof clearInterval === 'function' ? clearInterval : null);
  const setDelay = options.setTimeoutFn || (typeof setTimeout === 'function' ? setTimeout : null);
  const clearDelay = options.clearTimeoutFn || (typeof clearTimeout === 'function' ? clearTimeout : null);

  const sessionId = getOrCreateStorageId(sessionStore, 'sentaient_analytics_session_id', 's');
  const visitorId = getOrCreateStorageId(localStore, 'sentaient_analytics_visitor_id', 'v');

  const analyticsOrigin = String(
    options.analyticsOrigin || (win?.location?.origin || 'https://sentaient.com')
  ).replace(/\/+$/, '');
  const ingestUrl = `${analyticsOrigin}/.netlify/functions/analytics-ingest`;

  let baseContext = {
    embedSource: options.embedSource || 'sentaient_site',
    hostOrigin: options.hostOrigin || win?.location?.origin || 'https://sentaient.com',
    hostDomain: safeHostname(options.hostOrigin || win?.location?.origin || 'https://sentaient.com'),
    hostPath: options.hostPath || win?.location?.pathname || '/',
  };

  let latestSnapshot = options.initialSnapshot && typeof options.initialSnapshot === 'object'
    ? { ...options.initialSnapshot }
    : {};

  let isPlayingActive = false;
  let lastFlushMs = 0;
  let heartbeatId = null;
  let disposed = false;
  const debounceTimers = new Map();

  function buildPayload(eventName, extra = {}) {
    const snap = { ...latestSnapshot, ...(extra.snapshot || {}) };
    const cleanExtra = { ...extra };
    delete cleanExtra.snapshot;

    const hostOrigin = cleanExtra.hostOrigin || baseContext.hostOrigin;
    const hostDomain = cleanExtra.hostDomain || safeHostname(hostOrigin);
    const viewport =
      win && win.innerWidth > 0 && win.innerHeight > 0
        ? `${win.innerWidth}x${win.innerHeight}`
        : cleanExtra.viewport || 'unknown';

    return {
      eventName: String(eventName || 'mindwave_event'),
      sessionId,
      visitorId,
      embedSource: cleanExtra.embedSource || baseContext.embedSource,
      hostOrigin,
      hostDomain,
      hostPath: cleanExtra.hostPath || baseContext.hostPath,
      windowMode: snap.windowMode || cleanExtra.windowMode || 'minimized',
      presetId: snap.presetId || cleanExtra.presetId || null,
      presetLabel: snap.presetLabel || cleanExtra.presetLabel || null,
      visualId: snap.visualId || cleanExtra.visualId || null,
      audioMode: snap.audioMode || cleanExtra.audioMode || null,
      beatHz: Number.isFinite(Number(snap.beatHz ?? cleanExtra.beatHz))
        ? Number(snap.beatHz ?? cleanExtra.beatHz)
        : null,
      baseHz: Number.isFinite(Number(snap.baseHz ?? cleanExtra.baseHz))
        ? Number(snap.baseHz ?? cleanExtra.baseHz)
        : null,
      soundscapes: Array.isArray(snap.soundscapes)
        ? [...snap.soundscapes]
        : Array.isArray(cleanExtra.soundscapes)
        ? [...cleanExtra.soundscapes]
        : [],
      masterVolume: Number.isFinite(Number(snap.masterVolume ?? cleanExtra.masterVolume))
        ? Number(snap.masterVolume ?? cleanExtra.masterVolume)
        : null,
      beatsVolume: Number.isFinite(Number(snap.beatsVolume ?? cleanExtra.beatsVolume))
        ? Number(snap.beatsVolume ?? cleanExtra.beatsVolume)
        : null,
      atmosVolume: Number.isFinite(Number(snap.atmosVolume ?? cleanExtra.atmosVolume))
        ? Number(snap.atmosVolume ?? cleanExtra.atmosVolume)
        : null,
      beatSync: snap.beatSync !== undefined ? Boolean(snap.beatSync) : cleanExtra.beatSync,
      timerMinutes: Number.isFinite(Number(snap.timerMinutes ?? cleanExtra.timerMinutes))
        ? Number(snap.timerMinutes ?? cleanExtra.timerMinutes)
        : null,
      listenSeconds: Math.max(0, Math.round(Number(cleanExtra.listenSeconds) || 0)),
      deviceType: cleanExtra.deviceType || detectDeviceType(),
      viewport,
      timestamp: new Date(nowFn()).toISOString(),
      ...cleanExtra,
    };
  }

  function deliver(payload, { useBeacon = false } = {}) {
    if (disposed && !useBeacon) return;

    // 1. Local ring buffer for offline/instant dashboard reads
    persistLocalEvent(localStore, payload);

    // 2. Same-origin ComprehensiveAnalytics feature rollup hook
    if (typeof options.onLocalFeature === 'function') {
      try {
        options.onLocalFeature('MindWave Embed', payload.eventName, payload);
      } catch {}
    }

    // 3. Parent host bridge hook (for /mindwave-embed.js)
    if (typeof options.onBridgeEmit === 'function') {
      try {
        options.onBridgeEmit('mindwave:analytics', { event: payload });
      } catch {}
    }

    // 4. Google Analytics gtag mirror
    if (typeof gtagFn === 'function') {
      try {
        gtagFn('event', payload.eventName, {
          event_category: 'mindwave_embed',
          event_label: `${payload.hostDomain}:${payload.presetId || payload.windowMode}`,
          embed_source: payload.embedSource,
          host_domain: payload.hostDomain,
          window_mode: payload.windowMode,
          preset_id: payload.presetId || undefined,
          visual_id: payload.visualId || undefined,
          value: payload.listenSeconds > 0 ? payload.listenSeconds : 1,
        });
      } catch {}
    }

    // 5. Server persistence via Netlify analytics-ingest (CORS-safe)
    const bodyStr = JSON.stringify({ type: 'mindwave_embed_event', payload });
    if (useBeacon && typeof sendBeaconFn === 'function') {
      try {
        const blob =
          typeof Blob !== 'undefined'
            ? new Blob([bodyStr], { type: 'application/json' })
            : bodyStr;
        const ok = sendBeaconFn(ingestUrl, blob);
        if (ok) return;
      } catch {}
    }
    if (typeof fetchFn === 'function') {
      try {
        const maybePromise = fetchFn(ingestUrl, {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: bodyStr,
          keepalive: true,
        });
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {});
        }
      } catch {}
    }
  }

  function track(eventName, extraPayload = {}, opts = {}) {
    const payload = buildPayload(eventName, extraPayload);
    deliver(payload, opts);
    return payload;
  }

  function trackDebounced(key, eventName, extraPayload = {}, delayMs = 800) {
    if (!setDelay || !clearDelay) {
      return track(eventName, extraPayload);
    }
    const existing = debounceTimers.get(key);
    if (existing) clearDelay(existing);
    const id = setDelay(() => {
      debounceTimers.delete(key);
      track(eventName, extraPayload);
    }, delayMs);
    debounceTimers.set(key, id);
    return undefined;
  }

  function updateContext(patch = {}) {
    const nextOrigin = patch.hostOrigin || baseContext.hostOrigin;
    baseContext = {
      ...baseContext,
      ...patch,
      hostOrigin: nextOrigin,
      hostDomain: patch.hostDomain || safeHostname(nextOrigin),
    };
  }

  function updateSnapshot(snapshot = {}) {
    latestSnapshot = { ...latestSnapshot, ...snapshot };
  }

  function stopHeartbeat() {
    if (heartbeatId && clearTimer) {
      clearTimer(heartbeatId);
      heartbeatId = null;
    }
  }

  function flushListenSeconds(snapshot = null, opts = {}) {
    if (snapshot) updateSnapshot(snapshot);
    if (!isPlayingActive || lastFlushMs <= 0) return 0;
    const now = nowFn();
    const deltaSec = Math.floor((now - lastFlushMs) / 1000);
    if (deltaSec <= 0) return 0;
    lastFlushMs = now;
    const eventName = opts.eventName || 'mindwave_listen_heartbeat';
    track(eventName, { listenSeconds: deltaSec }, { useBeacon: Boolean(opts.useBeacon) });
    return deltaSec;
  }

  function startPlaybackSession(snapshot = null) {
    if (snapshot) updateSnapshot(snapshot);
    if (!isPlayingActive) {
      isPlayingActive = true;
      lastFlushMs = nowFn();
      stopHeartbeat();
      if (setTimer) {
        heartbeatId = setTimer(() => {
          flushListenSeconds(null, { eventName: 'mindwave_listen_heartbeat' });
        }, HEARTBEAT_INTERVAL_MS);
        if (heartbeatId && typeof heartbeatId.unref === 'function') heartbeatId.unref();
      }
    }
  }

  function stopPlaybackSession(snapshot = null, opts = {}) {
    if (snapshot) updateSnapshot(snapshot);
    const flushed = flushListenSeconds(null, {
      eventName: opts.eventName || 'mindwave_play_paused',
      useBeacon: Boolean(opts.useBeacon),
    });
    if (flushed === 0 && opts.emitIfZero) {
      track(opts.eventName || 'mindwave_play_paused', { listenSeconds: 0 }, { useBeacon: Boolean(opts.useBeacon) });
    }
    isPlayingActive = false;
    lastFlushMs = 0;
    stopHeartbeat();
    return flushed;
  }

  const handlePageHide = () => {
    flushListenSeconds(null, { useBeacon: true, eventName: 'mindwave_listen_flush' });
  };
  const handleVisibilityChange = () => {
    if (doc && doc.visibilityState === 'hidden') {
      flushListenSeconds(null, { useBeacon: true, eventName: 'mindwave_listen_flush' });
    }
  };

  if (win && typeof win.addEventListener === 'function') {
    win.addEventListener('pagehide', handlePageHide);
  }
  if (doc && typeof doc.addEventListener === 'function') {
    doc.addEventListener('visibilitychange', handleVisibilityChange);
  }

  function dispose() {
    if (disposed) return;
    flushListenSeconds(null, { useBeacon: true, eventName: 'mindwave_listen_flush' });
    disposed = true;
    stopHeartbeat();
    if (clearDelay) {
      for (const id of debounceTimers.values()) clearDelay(id);
    }
    debounceTimers.clear();
    if (win && typeof win.removeEventListener === 'function') {
      win.removeEventListener('pagehide', handlePageHide);
    }
    if (doc && typeof doc.removeEventListener === 'function') {
      doc.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  }

  return {
    sessionId,
    visitorId,
    ingestUrl,
    track,
    trackDebounced,
    updateContext,
    updateSnapshot,
    startPlaybackSession,
    flushListenSeconds,
    stopPlaybackSession,
    dispose,
  };
}

/**
 * Pure aggregator shared by client ComprehensiveAnalytics and Admin Analytics Dashboard.
 */
export function aggregateMindWaveEmbedEvents(events = []) {
  const list = Array.isArray(events) ? events : [];
  const hostMap = new Map();
  const sourceMap = new Map();
  const presetMap = new Map();
  const visualMap = new Map();
  const soundscapeMap = new Map();
  const audioModeMap = new Map();
  const sessionSet = new Set();
  const playSessions = new Set();
  const byWindowMode = { minimized: 0, compact: 0, fullscreen: 0 };

  let totalEvents = 0;
  let totalImpressions = 0;
  let totalOpens = 0;
  let totalFullscreenOpens = 0;
  let totalMinimizes = 0;
  let totalPlays = 0;
  let totalListenSeconds = 0;
  let snippetCopies = 0;
  let studioClickthroughs = 0;

  for (const raw of list) {
    const ev = raw && typeof raw === 'object' ? raw.payload || raw : null;
    if (!ev || !ev.eventName) continue;
    totalEvents += 1;

    const name = String(ev.eventName);
    const domain = safeHostname(ev.hostDomain || ev.hostOrigin || 'unknown');
    const source = String(ev.embedSource || 'unknown');
    const listenSec = Math.max(0, Math.round(Number(ev.listenSeconds) || 0));

    if (ev.sessionId) sessionSet.add(String(ev.sessionId));

    let hostEntry = hostMap.get(domain);
    if (!hostEntry) {
      hostEntry = {
        domain,
        embedSource: source,
        impressions: 0,
        opens: 0,
        fullscreenOpens: 0,
        plays: 0,
        listenSeconds: 0,
      };
      hostMap.set(domain, hostEntry);
    }

    sourceMap.set(source, (sourceMap.get(source) || 0) + 1);

    if (ev.windowMode && Object.prototype.hasOwnProperty.call(byWindowMode, ev.windowMode)) {
      byWindowMode[ev.windowMode] += 1;
    }

    if (name === 'mindwave_embed_impression' || name === 'mindwave_embed_loaded') {
      totalImpressions += 1;
      hostEntry.impressions += 1;
    } else if (name === 'mindwave_mode_changed') {
      if (ev.toMode === 'compact') {
        totalOpens += 1;
        hostEntry.opens += 1;
      } else if (ev.toMode === 'fullscreen') {
        totalOpens += 1;
        totalFullscreenOpens += 1;
        hostEntry.opens += 1;
        hostEntry.fullscreenOpens += 1;
      } else if (ev.toMode === 'minimized') {
        totalMinimizes += 1;
      }
    } else if (name === 'mindwave_play_started') {
      totalPlays += 1;
      hostEntry.plays += 1;
      if (ev.sessionId) playSessions.add(String(ev.sessionId));
    } else if (name === 'mindwave_snippet_copied') {
      snippetCopies += 1;
    } else if (name === 'mindwave_studio_link_clicked') {
      studioClickthroughs += 1;
    }

    if (listenSec > 0) {
      totalListenSeconds += listenSec;
      hostEntry.listenSeconds += listenSec;
      if (ev.sessionId) playSessions.add(String(ev.sessionId));
    }

    if (ev.presetId && (name === 'mindwave_preset_selected' || name === 'mindwave_play_started')) {
      const id = String(ev.presetId);
      const prev = presetMap.get(id) || { id, label: ev.presetLabel || id, count: 0 };
      prev.count += 1;
      presetMap.set(id, prev);
    }

    if (ev.visualId && (name === 'mindwave_visual_selected' || name === 'mindwave_play_started')) {
      const id = String(ev.visualId);
      const prev = visualMap.get(id) || { id, count: 0 };
      prev.count += 1;
      visualMap.set(id, prev);
    }

    if (name === 'mindwave_soundscape_toggled' && ev.soundscapeId && ev.enabled !== false) {
      const id = String(ev.soundscapeId);
      const prev = soundscapeMap.get(id) || { id, count: 0 };
      prev.count += 1;
      soundscapeMap.set(id, prev);
    } else if (name === 'mindwave_play_started' && Array.isArray(ev.soundscapes)) {
      for (const sc of ev.soundscapes) {
        const id = String(sc);
        const prev = soundscapeMap.get(id) || { id, count: 0 };
        prev.count += 1;
        soundscapeMap.set(id, prev);
      }
    }

    if (ev.audioMode && (name === 'mindwave_audio_mode_changed' || name === 'mindwave_play_started')) {
      const id = String(ev.audioMode);
      const prev = audioModeMap.get(id) || { id, count: 0 };
      prev.count += 1;
      audioModeMap.set(id, prev);
    }
  }

  const byHostDomain = Array.from(hostMap.values()).sort((a, b) => {
    if (b.plays !== a.plays) return b.plays - a.plays;
    if (b.impressions !== a.impressions) return b.impressions - a.impressions;
    return b.listenSeconds - a.listenSeconds;
  });

  const recentEvents = list
    .map((raw) => (raw && typeof raw === 'object' ? raw.payload || raw : null))
    .filter((ev) => ev && ev.eventName)
    .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime())
    .slice(0, 40)
    .map((ev) => ({
      eventName: String(ev.eventName),
      timestamp: ev.timestamp || null,
      hostDomain: safeHostname(ev.hostDomain || ev.hostOrigin || 'unknown'),
      embedSource: String(ev.embedSource || 'unknown'),
      windowMode: ev.windowMode || null,
      toMode: ev.toMode || null,
      presetId: ev.presetId || null,
      visualId: ev.visualId || null,
      audioMode: ev.audioMode || null,
      listenSeconds: Math.max(0, Math.round(Number(ev.listenSeconds) || 0)),
    }));

  const avgSessionListenSeconds =
    playSessions.size > 0
      ? Math.round(totalListenSeconds / playSessions.size)
      : totalPlays > 0
      ? Math.round(totalListenSeconds / totalPlays)
      : 0;

  return {
    totalEvents,
    totalImpressions,
    totalOpens,
    totalFullscreenOpens,
    totalMinimizes,
    totalPlays,
    totalListenSeconds,
    avgSessionListenSeconds,
    uniqueHosts: hostMap.size,
    uniqueSessions: sessionSet.size,
    snippetCopies,
    studioClickthroughs,
    byHostDomain,
    byEmbedSource: Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
    byPreset: Array.from(presetMap.values()).sort((a, b) => b.count - a.count),
    byVisual: Array.from(visualMap.values()).sort((a, b) => b.count - a.count),
    bySoundscape: Array.from(soundscapeMap.values()).sort((a, b) => b.count - a.count),
    byAudioMode: Array.from(audioModeMap.values()).sort((a, b) => b.count - a.count),
    byWindowMode,
    recentEvents,
  };
}
