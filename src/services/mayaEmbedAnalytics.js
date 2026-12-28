export const MAYA_EMBED_EVENTS_STORAGE_KEY = 'sentaient_maya_embed_events_v1';
export const MAX_LOCAL_EVENTS = 500;
export const HEARTBEAT_INTERVAL_MS = 30000;
export const DEFAULT_ANALYTICS_ORIGIN = 'https://sentaient.com';

export function extractHostDomain(originOrUrl) {
  const raw = String(originOrUrl || '').trim();
  if (!raw || raw === 'unknown') return 'unknown';
  try {
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return raw.replace(/^https?:\/\//i, '').split('/')[0].split(':')[0].toLowerCase() || 'unknown';
  }
}

export function resolveMayaEmbedSourceLabel(source) {
  switch (String(source || '').toLowerCase()) {
    case 'sentaient_site':
      return 'sentAIent.com';
    case 'first_party_embed':
      return '14-App Ecosystem';
    case 'external_embed':
      return 'External Client Site';
    case 'standalone_studio':
      return 'Maya Studio';
    default:
      return source || 'Unknown';
  }
}

export function detectMayaEmbedSource({
  embedded = false,
  isExternalClient = false,
  isFirstPartyVerified = false,
  appId = '',
} = {}) {
  const cleanApp = String(appId || '').trim().toLowerCase();
  if (embedded && isFirstPartyVerified) return 'first_party_embed';
  if (embedded && isExternalClient) return 'external_embed';
  if (embedded && !isExternalClient) return 'standalone_studio';
  if (!embedded && cleanApp && cleanApp !== 'sentaient') return 'first_party_embed';
  return 'sentaient_site';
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

function resolveAnalyticsOrigin(explicitOrigin) {
  if (explicitOrigin) return String(explicitOrigin).replace(/\/+$/, '');
  if (typeof window !== 'undefined' && window.location?.origin && /^https?:\/\//i.test(window.location.origin)) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return DEFAULT_ANALYTICS_ORIGIN;
}

export function persistLocalMayaEmbedEvent(eventRecord, storageOverride = null) {
  const storage =
    storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!storage || !eventRecord) return;
  try {
    const existing = safeJsonParse(storage.getItem(MAYA_EMBED_EVENTS_STORAGE_KEY), []);
    const list = Array.isArray(existing) ? existing : [];
    const next = [eventRecord, ...list].slice(0, MAX_LOCAL_EVENTS);
    storage.setItem(MAYA_EMBED_EVENTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadLocalMayaEmbedEvents(storageOverride = null) {
  const storage =
    storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!storage) return [];
  try {
    const parsed = safeJsonParse(storage.getItem(MAYA_EMBED_EVENTS_STORAGE_KEY), []);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function sendRemoteMayaEvent(ingestUrl, payload, { useBeacon = false, fetchFn, sendBeaconFn } = {}) {
  const bodyStr = JSON.stringify({ type: 'maya_embed_event', payload });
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

/**
 * Lightweight one-shot helper for standalone UI surfaces (MayaLauncherButton,
 * Admin Analytics snippet copies, etc.).
 */
export function recordMayaEmbedStandaloneEvent(eventName, payload = {}, options = {}) {
  const win = typeof window !== 'undefined' ? window : null;
  const localStore =
    options.localStorage || (typeof localStorage !== 'undefined' ? localStorage : null);
  const sessionStore =
    options.sessionStorage || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
  const fetchFn = options.fetchFn || (typeof fetch === 'function' ? fetch : null);
  const sendBeaconFn =
    options.sendBeaconFn ||
    (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function'
      ? (url, data) => navigator.sendBeacon(url, data)
      : null);
  const gtagFn = options.gtagFn || (win && typeof win.gtag === 'function' ? win.gtag : null);

  const sessionId =
    payload.sessionId || getOrCreateStorageId(sessionStore, 'sentaient_analytics_session_id', 's');
  const visitorId =
    payload.visitorId || getOrCreateStorageId(localStore, 'sentaient_analytics_visitor_id', 'v');

  const hostOrigin = payload.hostOrigin || win?.location?.origin || DEFAULT_ANALYTICS_ORIGIN;
  const hostDomain = payload.hostDomain || extractHostDomain(hostOrigin);
  const hostPath = payload.hostPath || win?.location?.pathname || '/';
  const appId = String(payload.appId || 'sentaient').trim().toLowerCase() || 'sentaient';
  const embedSource = payload.embedSource || (appId === 'sentaient' ? 'sentaient_site' : 'first_party_embed');

  const record = {
    eventName: String(eventName || 'maya_embed_event'),
    sessionId,
    visitorId,
    embedSource,
    appId,
    siteId: payload.siteId || appId,
    siteName: payload.siteName || 'Ask Maya',
    hostOrigin,
    hostDomain,
    hostPath,
    launcherPosition: payload.launcherPosition || null,
    launcherState: payload.launcherState || null,
    deviceType: payload.deviceType || detectDeviceType(),
    timestamp: payload.timestamp || new Date().toISOString(),
    ...payload,
  };

  if (options.flushLocal !== false) {
    persistLocalMayaEmbedEvent(record, localStore);
  }

  if (typeof gtagFn === 'function') {
    try {
      gtagFn('event', record.eventName, {
        event_category: 'maya_embed',
        event_label: `${record.hostDomain}:${record.appId}`,
        embed_source: record.embedSource,
        host_domain: record.hostDomain,
        app_id: record.appId,
      });
    } catch {}
  }

  if (options.sendRemote !== false) {
    const analyticsOrigin = resolveAnalyticsOrigin(options.analyticsOrigin);
    const ingestUrl = `${analyticsOrigin}/.netlify/functions/analytics-ingest`;
    sendRemoteMayaEvent(ingestUrl, record, {
      useBeacon: Boolean(options.useBeacon),
      fetchFn,
      sendBeaconFn,
    });
  }

  return record;
}

/**
 * Persistent analytics tracker for embedded & native Maya chatbot surfaces.
 * Mirrors createMindWaveAnalyticsTracker with 5-channel delivery and 30s active
 * chat engagement heartbeats + beacon flush on pagehide/visibilitychange.
 */
export function createMayaEmbedAnalyticsTracker(options = {}) {
  const win = typeof window !== 'undefined' ? window : null;
  const doc = typeof document !== 'undefined' ? document : null;
  const localStore =
    options.localStorage || (typeof localStorage !== 'undefined' ? localStorage : null);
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
  const setTimer =
    options.setIntervalFn || (typeof setInterval === 'function' ? setInterval : null);
  const clearTimer =
    options.clearIntervalFn || (typeof clearInterval === 'function' ? clearInterval : null);
  const setDelay =
    options.setTimeoutFn || (typeof setTimeout === 'function' ? setTimeout : null);
  const clearDelay =
    options.clearTimeoutFn || (typeof clearTimeout === 'function' ? clearTimeout : null);

  const sessionId = getOrCreateStorageId(sessionStore, 'sentaient_analytics_session_id', 's');
  const visitorId = getOrCreateStorageId(localStore, 'sentaient_analytics_visitor_id', 'v');

  const analyticsOrigin = resolveAnalyticsOrigin(options.analyticsOrigin);
  const ingestUrl = `${analyticsOrigin}/.netlify/functions/analytics-ingest`;

  const initialHostOrigin = options.hostOrigin || win?.location?.origin || DEFAULT_ANALYTICS_ORIGIN;
  let baseContext = {
    embedSource: options.embedSource || 'sentaient_site',
    appId: String(options.appId || 'sentaient').trim().toLowerCase() || 'sentaient',
    siteId: options.siteId || String(options.appId || 'sentaient').trim().toLowerCase() || 'sentaient',
    siteName: options.siteName || 'Ask Maya',
    hostOrigin: initialHostOrigin,
    hostDomain: extractHostDomain(options.hostDomain || initialHostOrigin),
    hostPath: options.hostPath || win?.location?.pathname || '/',
    launcherPosition: options.launcherPosition || 'bottom-right',
    launcherState: options.launcherState || 'expanded',
  };

  let latestSnapshot = {
    avatarId: options.avatarId || null,
    workflowMode: options.workflowMode || 'concierge',
    language: options.language || 'en-US',
    lipSyncEnabled: options.lipSyncEnabled !== undefined ? Boolean(options.lipSyncEnabled) : true,
    ...(options.initialSnapshot && typeof options.initialSnapshot === 'object'
      ? options.initialSnapshot
      : {}),
  };

  let isEngagementActive = false;
  let lastFlushMs = 0;
  let heartbeatId = null;
  let disposed = false;
  const debounceTimers = new Map();

  function buildPayload(eventName, extra = {}) {
    const snap = { ...latestSnapshot, ...(extra.snapshot || {}) };
    const cleanExtra = { ...extra };
    delete cleanExtra.snapshot;

    const hostOrigin = cleanExtra.hostOrigin || baseContext.hostOrigin;
    const hostDomain = cleanExtra.hostDomain || extractHostDomain(hostOrigin);
    const viewport =
      win && win.innerWidth > 0 && win.innerHeight > 0
        ? `${win.innerWidth}x${win.innerHeight}`
        : cleanExtra.viewport || 'unknown';

    const activeSecondsDelta = Math.max(0, Math.round(Number(cleanExtra.activeSecondsDelta) || 0));
    const latencyMs = Number.isFinite(Number(cleanExtra.latencyMs))
      ? Math.max(0, Math.round(Number(cleanExtra.latencyMs)))
      : 0;

    return {
      eventName: String(eventName || 'maya_embed_event'),
      sessionId,
      visitorId,
      embedSource: cleanExtra.embedSource || baseContext.embedSource,
      appId: String(cleanExtra.appId || baseContext.appId || 'sentaient').trim().toLowerCase(),
      siteId: cleanExtra.siteId || baseContext.siteId,
      siteName: cleanExtra.siteName || baseContext.siteName,
      hostOrigin,
      hostDomain,
      hostPath: cleanExtra.hostPath || baseContext.hostPath,
      launcherPosition: cleanExtra.launcherPosition || baseContext.launcherPosition,
      launcherState: cleanExtra.launcherState || baseContext.launcherState,
      avatarId: cleanExtra.avatarId !== undefined ? cleanExtra.avatarId : snap.avatarId || null,
      workflowMode: cleanExtra.workflowMode || snap.workflowMode || null,
      language: cleanExtra.language || snap.language || null,
      lipSyncEnabled:
        cleanExtra.lipSyncEnabled !== undefined
          ? Boolean(cleanExtra.lipSyncEnabled)
          : snap.lipSyncEnabled,
      activeSecondsDelta,
      latencyMs,
      deviceType: cleanExtra.deviceType || detectDeviceType(),
      viewport,
      timestamp: new Date(nowFn()).toISOString(),
      ...cleanExtra,
    };
  }

  function deliver(payload, { useBeacon = false, flushLocal = true } = {}) {
    if (disposed && !useBeacon) return;

    // 1. Local ring buffer for offline/instant dashboard reads
    if (flushLocal) {
      persistLocalMayaEmbedEvent(payload, localStore);
    }

    // 2. Same-origin ComprehensiveAnalytics feature rollup hook
    if (typeof options.onLocalFeature === 'function') {
      try {
        options.onLocalFeature(payload.eventName, payload);
      } catch {}
    }

    // 3. Parent host bridge hook (for /maya-concierge.js)
    if (typeof options.onBridgeEmit === 'function') {
      try {
        options.onBridgeEmit('maya:analytics', { event: payload });
      } catch {}
    }

    // 4. Google Analytics gtag mirror
    if (typeof gtagFn === 'function') {
      try {
        gtagFn('event', payload.eventName, {
          event_category: 'maya_embed',
          event_label: `${payload.hostDomain}:${payload.appId}`,
          embed_source: payload.embedSource,
          host_domain: payload.hostDomain,
          app_id: payload.appId,
          avatar_id: payload.avatarId || undefined,
          workflow_mode: payload.workflowMode || undefined,
          language: payload.language || undefined,
          value: payload.activeSecondsDelta > 0 ? payload.activeSecondsDelta : 1,
        });
      } catch {}
    }

    // 5. Server persistence via Netlify analytics-ingest (CORS-safe)
    sendRemoteMayaEvent(ingestUrl, payload, {
      useBeacon: Boolean(useBeacon),
      fetchFn,
      sendBeaconFn,
    });
  }

  function track(eventName, extraPayload = {}, opts = {}) {
    const payload = buildPayload(eventName, extraPayload);
    deliver(payload, opts);
    return payload;
  }

  function trackDebounced(key, eventName, extraPayload = {}, delayMs = 600) {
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
      appId: String(patch.appId || baseContext.appId || 'sentaient').trim().toLowerCase(),
      hostOrigin: nextOrigin,
      hostDomain: patch.hostDomain || extractHostDomain(nextOrigin),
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

  function flushActiveSeconds({ reason = 'flush', useBeacon = false, eventName = 'maya_session_flush' } = {}) {
    if (!isEngagementActive || lastFlushMs <= 0) return 0;
    const now = nowFn();
    const deltaSec = Math.floor((now - lastFlushMs) / 1000);
    if (deltaSec <= 0) return 0;
    lastFlushMs = now;
    track(
      eventName,
      { activeSecondsDelta: deltaSec, reason },
      { useBeacon: Boolean(useBeacon) }
    );
    return deltaSec;
  }

  function startEngagementSession(snapshot = null) {
    if (snapshot) updateSnapshot(snapshot);
    if (!isEngagementActive) {
      isEngagementActive = true;
      lastFlushMs = nowFn();
      stopHeartbeat();
      if (setTimer) {
        heartbeatId = setTimer(() => {
          flushActiveSeconds({ reason: 'heartbeat', eventName: 'maya_session_heartbeat' });
        }, HEARTBEAT_INTERVAL_MS);
        if (heartbeatId && typeof heartbeatId.unref === 'function') heartbeatId.unref();
      }
    }
  }

  function stopEngagementSession({ reason = 'close', useBeacon = false } = {}) {
    const flushed = flushActiveSeconds({
      reason,
      useBeacon: Boolean(useBeacon),
      eventName: 'maya_session_flush',
    });
    isEngagementActive = false;
    lastFlushMs = 0;
    stopHeartbeat();
    return flushed;
  }

  const handlePageHide = () => {
    flushActiveSeconds({ reason: 'pagehide', useBeacon: true, eventName: 'maya_session_flush' });
  };
  const handleVisibilityChange = () => {
    if (doc && doc.visibilityState === 'hidden') {
      flushActiveSeconds({ reason: 'visibilitychange', useBeacon: true, eventName: 'maya_session_flush' });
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
    flushActiveSeconds({ reason: 'dispose', useBeacon: true, eventName: 'maya_session_flush' });
    disposed = true;
    isEngagementActive = false;
    lastFlushMs = 0;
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
    startEngagementSession,
    flushActiveSeconds,
    stopEngagementSession,
    dispose,
  };
}

/**
 * Pure deterministic aggregator shared by client ComprehensiveAnalytics,
 * Admin Analytics Dashboard, and mirrored 1:1 in netlify/functions/analytics-ingest.js.
 */
export function aggregateMayaEmbedEvents(events = []) {
  const list = Array.isArray(events) ? events : [];
  const hostMap = new Map();
  const appMap = new Map();
  const sourceMap = new Map();
  const avatarMap = new Map();
  const workflowMap = new Map();
  const languageMap = new Map();
  const featureMap = new Map();
  const positionMap = new Map();
  const stateMap = new Map();
  const sessionSet = new Set();

  let totalEvents = 0;
  let totalImpressions = 0;
  let totalOpens = 0;
  let totalCloses = 0;
  let totalMinimizes = 0;
  let totalExpands = 0;
  let totalTurns = 0;
  let totalQueries = 0;
  let totalVoiceTurns = 0;
  let totalVisionTurns = 0;
  let totalActiveSeconds = 0;
  let totalLatencyMs = 0;
  let latencySamples = 0;
  let totalLeads = 0;
  let totalDemoClicks = 0;
  let studioClickthroughs = 0;
  let snippetCopies = 0;

  const normalizedRecords = [];

  for (const raw of list) {
    const ev = raw && typeof raw === 'object' ? raw.payload || raw : null;
    if (!ev || !ev.eventName) continue;
    normalizedRecords.push(ev);
    totalEvents += 1;

    const name = String(ev.eventName);
    const domain = extractHostDomain(ev.hostDomain || ev.hostOrigin || 'unknown');
    const appId = String(ev.appId || 'sentaient').trim().toLowerCase() || 'sentaient';
    const source = String(ev.embedSource || 'unknown');
    const activeSec = Math.max(0, Math.round(Number(ev.activeSecondsDelta) || 0));
    const latency = Math.max(0, Math.round(Number(ev.latencyMs) || 0));
    const ts = ev.timestamp || null;

    if (ev.sessionId) sessionSet.add(String(ev.sessionId));

    const hostKey = `${domain}::${appId}`;
    let hostEntry = hostMap.get(hostKey);
    if (!hostEntry) {
      hostEntry = {
        domain,
        appId,
        embedSource: source,
        events: 0,
        impressions: 0,
        opens: 0,
        minimizes: 0,
        expands: 0,
        turns: 0,
        voiceTurns: 0,
        leads: 0,
        activeSeconds: 0,
        lastSeen: ts,
      };
      hostMap.set(hostKey, hostEntry);
    }
    hostEntry.events += 1;
    if (ts && (!hostEntry.lastSeen || new Date(ts).getTime() > new Date(hostEntry.lastSeen).getTime())) {
      hostEntry.lastSeen = ts;
    }

    let appEntry = appMap.get(appId);
    if (!appEntry) {
      appEntry = {
        appId,
        events: 0,
        impressions: 0,
        opens: 0,
        turns: 0,
        leads: 0,
        activeSeconds: 0,
      };
      appMap.set(appId, appEntry);
    }
    appEntry.events += 1;

    let srcEntry = sourceMap.get(source);
    if (!srcEntry) {
      srcEntry = {
        source,
        label: resolveMayaEmbedSourceLabel(source),
        events: 0,
        opens: 0,
        turns: 0,
        activeSeconds: 0,
      };
      sourceMap.set(source, srcEntry);
    }
    srcEntry.events += 1;

    featureMap.set(name, (featureMap.get(name) || 0) + 1);

    if (ev.launcherPosition) {
      const pos = String(ev.launcherPosition);
      positionMap.set(pos, (positionMap.get(pos) || 0) + 1);
    }
    if (ev.launcherState) {
      const st = String(ev.launcherState);
      stateMap.set(st, (stateMap.get(st) || 0) + 1);
    }

    if (name === 'maya_embed_impression' || name === 'maya_embed_loaded') {
      totalImpressions += 1;
      hostEntry.impressions += 1;
      appEntry.impressions += 1;
    } else if (name === 'maya_embed_opened' || name === 'maya_launcher_clicked') {
      totalOpens += 1;
      hostEntry.opens += 1;
      appEntry.opens += 1;
      srcEntry.opens += 1;
    } else if (name === 'maya_embed_closed') {
      totalCloses += 1;
    } else if (name === 'maya_launcher_minimized') {
      totalMinimizes += 1;
      hostEntry.minimizes += 1;
    } else if (name === 'maya_launcher_expanded') {
      totalExpands += 1;
      hostEntry.expands += 1;
    } else if (name === 'maya_query') {
      totalQueries += 1;
    } else if (name === 'maya_turn_completed') {
      totalTurns += 1;
      hostEntry.turns += 1;
      appEntry.turns += 1;
      srcEntry.turns += 1;
      if (latency > 0) {
        totalLatencyMs += latency;
        latencySamples += 1;
      }
      if (ev.voiceUsed) {
        totalVoiceTurns += 1;
        hostEntry.voiceTurns += 1;
      }
      if (ev.visionUsed) {
        totalVisionTurns += 1;
      }
    } else if (name === 'maya_voice_call_started') {
      totalVoiceTurns += 1;
      hostEntry.voiceTurns += 1;
    } else if (name === 'maya_lead_captured') {
      totalLeads += 1;
      hostEntry.leads += 1;
      appEntry.leads += 1;
    } else if (name === 'maya_demo_clicked') {
      totalDemoClicks += 1;
    } else if (name === 'maya_studio_link_clicked') {
      studioClickthroughs += 1;
    } else if (name === 'maya_snippet_copied') {
      snippetCopies += 1;
    }

    if ((name === 'maya_session_heartbeat' || name === 'maya_session_flush') && activeSec > 0) {
      totalActiveSeconds += activeSec;
      hostEntry.activeSeconds += activeSec;
      appEntry.activeSeconds += activeSec;
      srcEntry.activeSeconds += activeSec;
    }

    if (
      ev.avatarId &&
      (name === 'maya_avatar_changed' || name === 'maya_turn_completed' || name === 'maya_embed_opened')
    ) {
      const id = String(ev.avatarId);
      avatarMap.set(id, (avatarMap.get(id) || 0) + 1);
    }

    if (
      ev.workflowMode &&
      (name === 'maya_workflow_changed' || name === 'maya_turn_completed' || name === 'maya_query')
    ) {
      const wf = String(ev.workflowMode);
      workflowMap.set(wf, (workflowMap.get(wf) || 0) + 1);
    }

    if (
      ev.language &&
      (name === 'maya_language_changed' || name === 'maya_turn_completed' || name === 'maya_query')
    ) {
      const lang = String(ev.language);
      languageMap.set(lang, (languageMap.get(lang) || 0) + 1);
    }
  }

  const uniqueHostSet = new Set();
  for (const entry of hostMap.values()) {
    if (entry.domain && entry.domain !== 'unknown') {
      uniqueHostSet.add(entry.domain);
    }
  }

  const byHostDomain = Array.from(hostMap.values()).sort((a, b) => {
    if (b.turns !== a.turns) return b.turns - a.turns;
    if (b.opens !== a.opens) return b.opens - a.opens;
    if (b.impressions !== a.impressions) return b.impressions - a.impressions;
    return b.activeSeconds - a.activeSeconds;
  });

  const byApp = Array.from(appMap.values()).sort((a, b) => {
    if (b.turns !== a.turns) return b.turns - a.turns;
    if (b.opens !== a.opens) return b.opens - a.opens;
    return b.events - a.events;
  });

  const byEmbedSource = Array.from(sourceMap.values()).sort((a, b) => b.events - a.events);

  const byAvatar = Array.from(avatarMap.entries())
    .map(([avatarId, count]) => ({ avatarId, count }))
    .sort((a, b) => b.count - a.count);

  const byWorkflowMode = Array.from(workflowMap.entries())
    .map(([workflowMode, count]) => ({ workflowMode, count }))
    .sort((a, b) => b.count - a.count);

  const byLanguage = Array.from(languageMap.entries())
    .map(([language, count]) => ({ language, count }))
    .sort((a, b) => b.count - a.count);

  const byFeature = Array.from(featureMap.entries())
    .map(([feature, count]) => ({ feature, count }))
    .sort((a, b) => b.count - a.count);

  const byLauncherPosition = Array.from(positionMap.entries())
    .map(([position, count]) => ({ position, count }))
    .sort((a, b) => b.count - a.count);

  const byLauncherState = Array.from(stateMap.entries())
    .map(([state, count]) => ({ state, count }))
    .sort((a, b) => b.count - a.count);

  const recentEvents = normalizedRecords
    .sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime())
    .slice(0, 40)
    .map((ev) => ({
      timestamp: ev.timestamp || null,
      eventName: String(ev.eventName),
      hostDomain: extractHostDomain(ev.hostDomain || ev.hostOrigin || 'unknown'),
      appId: String(ev.appId || 'sentaient').trim().toLowerCase() || 'sentaient',
      embedSource: String(ev.embedSource || 'unknown'),
      avatarId: ev.avatarId || null,
      workflowMode: ev.workflowMode || null,
      language: ev.language || null,
      launcherPosition: ev.launcherPosition || null,
      launcherState: ev.launcherState || null,
      latencyMs: Math.max(0, Math.round(Number(ev.latencyMs) || 0)),
      activeSecondsDelta: Math.max(0, Math.round(Number(ev.activeSecondsDelta) || 0)),
      detail: ev.detail || ev.trigger || ev.actionName || ev.reason || null,
    }));

  const uniqueSessions = sessionSet.size;
  const avgSessionActiveSeconds =
    uniqueSessions > 0 ? Math.round(totalActiveSeconds / uniqueSessions) : 0;
  const avgLatencyMs = latencySamples > 0 ? Math.round(totalLatencyMs / latencySamples) : 0;
  const openRatePct =
    totalImpressions > 0
      ? Math.min(100, Math.round((totalOpens / totalImpressions) * 1000) / 10)
      : 0;

  return {
    totalEvents,
    totalImpressions,
    totalOpens,
    totalCloses,
    totalMinimizes,
    totalExpands,
    totalTurns,
    totalQueries,
    totalVoiceTurns,
    totalVisionTurns,
    totalActiveSeconds,
    avgSessionActiveSeconds,
    avgLatencyMs,
    totalLeads,
    totalDemoClicks,
    studioClickthroughs,
    snippetCopies,
    uniqueHosts: uniqueHostSet.size,
    uniqueSessions,
    openRatePct,
    byHostDomain,
    byApp,
    byEmbedSource,
    byAvatar,
    byWorkflowMode,
    byLanguage,
    byFeature,
    byLauncherPosition,
    byLauncherState,
    recentEvents,
  };
}
