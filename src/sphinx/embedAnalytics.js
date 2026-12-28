export const SPHINX_EMBED_EVENTS_STORAGE_KEY = 'sentaient_sphinx_embed_events_v1';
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
    const existing = safeJsonParse(storage.getItem(SPHINX_EMBED_EVENTS_STORAGE_KEY), []);
    const list = Array.isArray(existing) ? existing : [];
    const next = [event, ...list].slice(0, MAX_LOCAL_EVENTS);
    storage.setItem(SPHINX_EMBED_EVENTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadLocalSphinxEmbedEvents(storageOverride = null) {
  const storage =
    storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!storage) return [];
  try {
    const parsed = safeJsonParse(storage.getItem(SPHINX_EMBED_EVENTS_STORAGE_KEY), []);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function resolveSphinxEmbedSourceLabel(source) {
  switch (String(source || '').toLowerCase()) {
    case 'sentaient_site':
      return 'sentAIent.com';
    case 'external_script':
    case 'external_embed':
      return 'External Site';
    case 'standalone_embed':
      return 'Direct Embed';
    case 'first_party_embed':
      return '1st-Party App';
    default:
      return source || 'Unknown';
  }
}

/**
 * Persistent analytics tracker for the embeddable SPHINX widget.
 * 1:1 parity with MindWave's createMindWaveAnalyticsTracker (5-channel delivery).
 */
export function createSphinxAnalyticsTracker(options = {}) {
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

  let latestSnapshot =
    options.initialSnapshot && typeof options.initialSnapshot === 'object'
      ? { ...options.initialSnapshot }
      : {};

  let isOpenActive = false;
  let lastFlushMs = 0;
  let heartbeatId = null;
  let disposed = false;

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
      eventName: String(eventName || 'sphinx_embed_event'),
      sessionId,
      visitorId,
      embedSource: cleanExtra.embedSource || baseContext.embedSource,
      hostOrigin,
      hostDomain,
      hostPath: cleanExtra.hostPath || baseContext.hostPath,
      windowMode: snap.windowMode || cleanExtra.windowMode || 'minimized',
      activeTab: snap.activeTab || cleanExtra.activeTab || cleanExtra.tab || null,
      locationLabel: snap.locationLabel || cleanExtra.locationLabel || cleanExtra.label || null,
      alertCount: Number.isFinite(Number(snap.alertCount ?? cleanExtra.alertCount))
        ? Number(snap.alertCount ?? cleanExtra.alertCount)
        : null,
      dwellSeconds: Math.max(0, Math.round(Number(cleanExtra.dwellSeconds) || 0)),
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
        options.onLocalFeature('Sphinx Embed', payload.eventName, payload);
      } catch {}
    }

    // 3. Parent host bridge hook
    if (typeof options.onBridgeEmit === 'function') {
      try {
        options.onBridgeEmit('sphinx:analytics', { event: payload });
      } catch {}
    }

    // 4. Google Analytics gtag mirror
    if (typeof gtagFn === 'function') {
      try {
        gtagFn('event', payload.eventName, {
          event_category: 'sphinx_embed',
          event_label: `${payload.hostDomain}:${payload.activeTab || payload.windowMode}`,
          embed_source: payload.embedSource,
          host_domain: payload.hostDomain,
          window_mode: payload.windowMode,
          value: payload.dwellSeconds > 0 ? payload.dwellSeconds : 1,
        });
      } catch {}
    }

    // 5. Server persistence via Netlify analytics-ingest (CORS-safe)
    const bodyStr = JSON.stringify({ type: 'sphinx_embed_event', payload });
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

  function flushDwellSeconds(snapshot = null, opts = {}) {
    if (snapshot) updateSnapshot(snapshot);
    if (!isOpenActive || lastFlushMs <= 0) return 0;
    const now = nowFn();
    const deltaSec = Math.floor((now - lastFlushMs) / 1000);
    if (deltaSec <= 0) return 0;
    lastFlushMs = now;
    track(
      opts.eventName || 'sphinx_dwell_heartbeat',
      { dwellSeconds: deltaSec },
      { useBeacon: Boolean(opts.useBeacon) }
    );
    return deltaSec;
  }

  function startOpenSession(snapshot = null) {
    if (snapshot) updateSnapshot(snapshot);
    if (!isOpenActive) {
      isOpenActive = true;
      lastFlushMs = nowFn();
      stopHeartbeat();
      if (setTimer) {
        heartbeatId = setTimer(() => {
          flushDwellSeconds(null, { eventName: 'sphinx_dwell_heartbeat' });
        }, HEARTBEAT_INTERVAL_MS);
        if (heartbeatId && typeof heartbeatId.unref === 'function') heartbeatId.unref();
      }
    }
  }

  function stopOpenSession(snapshot = null, opts = {}) {
    if (snapshot) updateSnapshot(snapshot);
    const flushed = flushDwellSeconds(null, {
      eventName: opts.eventName || 'sphinx_dwell_flush',
      useBeacon: Boolean(opts.useBeacon),
    });
    isOpenActive = false;
    lastFlushMs = 0;
    stopHeartbeat();
    return flushed;
  }

  const handlePageHide = () => {
    flushDwellSeconds(null, { useBeacon: true, eventName: 'sphinx_dwell_flush' });
  };
  const handleVisibilityChange = () => {
    if (doc && doc.visibilityState === 'hidden') {
      flushDwellSeconds(null, { useBeacon: true, eventName: 'sphinx_dwell_flush' });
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
    flushDwellSeconds(null, { useBeacon: true, eventName: 'sphinx_dwell_flush' });
    disposed = true;
    stopHeartbeat();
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
    updateContext,
    updateSnapshot,
    startOpenSession,
    flushDwellSeconds,
    stopOpenSession,
    dispose,
  };
}

/**
 * Pure aggregator shared by client ComprehensiveAnalytics and Admin Analytics Dashboard.
 */
export function aggregateSphinxEmbedEvents(events = []) {
  const list = Array.isArray(events) ? events : [];
  const hostMap = new Map();
  const sourceMap = new Map();
  const tabMap = new Map();
  const sessionSet = new Set();
  const openSessions = new Set();
  const byWindowMode = { minimized: 0, compact: 0, tall: 0, fullscreen: 0 };

  let totalEvents = 0;
  let totalImpressions = 0;
  let totalOpens = 0;
  let totalFullscreenOpens = 0;
  let totalMinimizes = 0;
  let locationUpdates = 0;
  let profileSaves = 0;
  let fullAppClickthroughs = 0;
  let snippetCopies = 0;
  let totalDwellSeconds = 0;

  for (const raw of list) {
    const ev = raw && typeof raw === 'object' ? raw.payload || raw : null;
    if (!ev || !ev.eventName) continue;
    totalEvents += 1;

    const name = String(ev.eventName);
    const domain = safeHostname(ev.hostDomain || ev.hostOrigin || 'unknown');
    const source = String(ev.embedSource || 'unknown');
    const dwellSec = Math.max(0, Math.round(Number(ev.dwellSeconds) || 0));

    if (ev.sessionId) sessionSet.add(String(ev.sessionId));

    let hostEntry = hostMap.get(domain);
    if (!hostEntry) {
      hostEntry = {
        domain,
        embedSource: source,
        impressions: 0,
        opens: 0,
        fullscreenOpens: 0,
        locationUpdates: 0,
        profileSaves: 0,
        dwellSeconds: 0,
      };
      hostMap.set(domain, hostEntry);
    }

    sourceMap.set(source, (sourceMap.get(source) || 0) + 1);
    if (ev.windowMode && Object.prototype.hasOwnProperty.call(byWindowMode, ev.windowMode)) {
      byWindowMode[ev.windowMode] += 1;
    }

    if (name === 'sphinx_embed_impression' || name === 'sphinx_embed_loaded' || name === 'embed_ready') {
      totalImpressions += 1;
      hostEntry.impressions += 1;
    } else if (name === 'sphinx_mode_changed') {
      if (ev.toMode === 'compact' || ev.toMode === 'tall') {
        totalOpens += 1;
        hostEntry.opens += 1;
        if (ev.sessionId) openSessions.add(String(ev.sessionId));
      } else if (ev.toMode === 'fullscreen') {
        totalOpens += 1;
        totalFullscreenOpens += 1;
        hostEntry.opens += 1;
        hostEntry.fullscreenOpens += 1;
        if (ev.sessionId) openSessions.add(String(ev.sessionId));
      } else if (ev.toMode === 'minimized') {
        totalMinimizes += 1;
      }
    } else if (name === 'sphinx_location_updated' || name === 'embed_location_set') {
      locationUpdates += 1;
      hostEntry.locationUpdates += 1;
    } else if (name === 'sphinx_profile_saved' || name === 'embed_profile_saved') {
      profileSaves += 1;
      hostEntry.profileSaves += 1;
    } else if (name === 'sphinx_open_full' || name === 'embed_full_launch') {
      fullAppClickthroughs += 1;
    } else if (name === 'sphinx_snippet_copied') {
      snippetCopies += 1;
    }

    if (dwellSec > 0) {
      totalDwellSeconds += dwellSec;
      hostEntry.dwellSeconds += dwellSec;
      if (ev.sessionId) openSessions.add(String(ev.sessionId));
    }

    const tabId = ev.activeTab || ev.tab;
    if (tabId && (name === 'sphinx_tab_changed' || name === 'embed_tab_change')) {
      const id = String(tabId);
      const prev = tabMap.get(id) || { id, label: id.replace(/_/g, ' '), count: 0 };
      prev.count += 1;
      tabMap.set(id, prev);
    }
  }

  const byHostDomain = Array.from(hostMap.values()).sort(
    (a, b) => b.opens + b.impressions - (a.opens + a.impressions)
  );
  const recentEvents = list
    .map((r) => (r && typeof r === 'object' ? r.payload || r : null))
    .filter((ev) => ev && ev.eventName)
    .slice(0, 60);

  return {
    totalEvents,
    totalImpressions,
    totalOpens,
    totalFullscreenOpens,
    totalMinimizes,
    locationUpdates,
    profileSaves,
    fullAppClickthroughs,
    snippetCopies,
    totalDwellSeconds,
    avgSessionDwellSeconds: openSessions.size > 0 ? Math.round(totalDwellSeconds / openSessions.size) : 0,
    uniqueHosts: hostMap.size,
    uniqueSessions: sessionSet.size,
    byHostDomain,
    byEmbedSource: Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
    byTab: Array.from(tabMap.values()).sort((a, b) => b.count - a.count),
    byWindowMode,
    recentEvents,
  };
}

export function summarizeLocalSphinxEmbedEvents(storageOverride = null) {
  return aggregateSphinxEmbedEvents(loadLocalSphinxEmbedEvents(storageOverride));
}
