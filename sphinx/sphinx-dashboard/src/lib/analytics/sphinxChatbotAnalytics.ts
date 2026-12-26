import { getAnalyticsIngestUrl } from '../apiConfig';
import { trackAnalyticsEvent } from './attribution';

export type SphinxChatbotId =
  | 'maya_concierge_embed'
  | 'maya_3d_copilot'
  | 'sphinx_tactical_ai'
  | 'sphinx_embed_widget';

export type SphinxVoiceEventType =
  | 'mic_start'
  | 'mic_transcript'
  | 'wake_word'
  | 'tts_start'
  | 'tts_end'
  | 'voice_changed'
  | 'mute_toggle';

export type SphinxEmbedEventName =
  | 'embed_ready'
  | 'embed_tab_change'
  | 'embed_mode_toggle'
  | 'embed_location_set'
  | 'embed_profile_saved'
  | 'embed_pairing_synced'
  | 'embed_full_launch';

export interface ChatbotAnalyticsEvent {
  id: string;
  botId: SphinxChatbotId;
  appId: 'sphinx' | 'sphinx_embed';
  eventName: string;
  timestamp: string;
  latencyMs?: number;
  querySnippet?: string;
  metadata?: Record<string, unknown>;
}

export interface BotAnalyticsBucket {
  botId: SphinxChatbotId;
  opens: number;
  closes: number;
  queries: number;
  deepResearchQueries: number;
  completedTurns: number;
  failedTurns: number;
  totalLatencyMs: number;
  avgLatencyMs: number;
  actionsExecuted: number;
  voiceEvents: number;
  ttsSpokenCount: number;
  ttsTotalDurationMs: number;
  quickPromptClicks: number;
  errors: number;
  totalDwellSeconds: number;
  recentTopics: string[];
  topActions: Record<string, number>;
  lastActiveAt: string | null;
}

export interface SphinxChatbotAnalyticsSnapshot {
  appId: 'sphinx' | 'sphinx_embed';
  visitorId: string;
  sessionId: string;
  updatedAt: string;
  totals: {
    opens: number;
    queries: number;
    deepResearchQueries: number;
    completedTurns: number;
    failedTurns: number;
    avgLatencyMs: number;
    actionsExecuted: number;
    voiceEvents: number;
    ttsSpokenCount: number;
    quickPromptClicks: number;
    errors: number;
    totalDwellSeconds: number;
  };
  bots: Record<SphinxChatbotId, BotAnalyticsBucket>;
  recentEvents: ChatbotAnalyticsEvent[];
}

export interface SphinxAnalyticsInitOptions {
  appId?: 'sphinx' | 'sphinx_embed';
  endpoint?: string;
  transport?: (url: string, body: unknown, useBeacon?: boolean) => void;
}

const STORAGE_KEY_VISITOR_ID = 'sentaient_analytics_visitor_id';
const STORAGE_KEY_SESSION_ID = 'sentaient_analytics_session_id';
const STORAGE_KEY_SPHINX_BOTS = 'sphinx_chatbot_analytics_v1';
const STORAGE_KEY_FEATURE_USAGE = 'sentaient_analytics_feature_usage';
const STORAGE_KEY_APP_DWELL = 'sentaient_analytics_app_dwell';

const MAX_RECENT_EVENTS = 100;
const MAX_RECENT_TOPICS = 15;

export const SPHINX_CHATBOT_IDS: SphinxChatbotId[] = [
  'maya_concierge_embed',
  'maya_3d_copilot',
  'sphinx_tactical_ai',
  'sphinx_embed_widget',
];

function createEmptyBucket(botId: SphinxChatbotId): BotAnalyticsBucket {
  return {
    botId,
    opens: 0,
    closes: 0,
    queries: 0,
    deepResearchQueries: 0,
    completedTurns: 0,
    failedTurns: 0,
    totalLatencyMs: 0,
    avgLatencyMs: 0,
    actionsExecuted: 0,
    voiceEvents: 0,
    ttsSpokenCount: 0,
    ttsTotalDurationMs: 0,
    quickPromptClicks: 0,
    errors: 0,
    totalDwellSeconds: 0,
    recentTopics: [],
    topActions: {},
    lastActiveAt: null,
  };
}

function createEmptyBuckets(): Record<SphinxChatbotId, BotAnalyticsBucket> {
  return {
    maya_concierge_embed: createEmptyBucket('maya_concierge_embed'),
    maya_3d_copilot: createEmptyBucket('maya_3d_copilot'),
    sphinx_tactical_ai: createEmptyBucket('sphinx_tactical_ai'),
    sphinx_embed_widget: createEmptyBucket('sphinx_embed_widget'),
  };
}

function sanitizeText(raw: unknown, maxLen: number): string {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, ' ')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted-email]')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, maxLen);
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function isLocalDevHost(): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  const host = window.location.hostname || '';
  return host === 'localhost' || host === '127.0.0.1';
}

function getStorageSafe(kind: 'local' | 'session'): Storage | null {
  try {
    if (kind === 'local' && typeof localStorage !== 'undefined') return localStorage;
    if (kind === 'session' && typeof sessionStorage !== 'undefined') return sessionStorage;
  } catch {
    return null;
  }
  return null;
}

type MayaConciergeLike = {
  on?: (eventName: string, cb: (payload?: Record<string, unknown>) => void) => void;
  off?: (eventName: string, cb: (payload?: Record<string, unknown>) => void) => void;
};

type WindowWithSphinx = Window & {
  sphinx?: Record<string, unknown>;
  sphinxAnalytics?: SphinxChatbotAnalyticsPublicApi;
  MayaConcierge?: MayaConciergeLike;
};

export interface SphinxChatbotAnalyticsPublicApi {
  init: (options?: SphinxAnalyticsInitOptions) => SphinxChatbotAnalyticsPublicApi;
  trackOpen: (botId: SphinxChatbotId, meta?: Record<string, unknown>) => void;
  trackClose: (botId: SphinxChatbotId, meta?: Record<string, unknown>) => void;
  trackQuery: (
    botId: SphinxChatbotId,
    params: {
      query?: string;
      mode?: string;
      deepResearch?: boolean;
      inputMethod?: 'text' | 'voice' | 'quick_prompt' | 'incoming';
      personaId?: string;
      workflowMode?: string;
      vision?: boolean;
      [key: string]: unknown;
    }
  ) => void;
  trackTurnCompleted: (
    botId: SphinxChatbotId,
    params?: {
      latencyMs?: number;
      success?: boolean;
      mode?: string;
      modelUsed?: string;
      sourcesCount?: number;
      actionsCount?: number;
      actionTypes?: string[];
      voiceSpoken?: boolean;
      deepResearch?: boolean;
      [key: string]: unknown;
    }
  ) => void;
  trackActionExecuted: (
    botId: SphinxChatbotId,
    params: {
      actionType?: string;
      actionName?: string;
      ok?: boolean;
      error?: string | null;
      [key: string]: unknown;
    }
  ) => void;
  trackVoiceEvent: (
    botId: SphinxChatbotId,
    event: SphinxVoiceEventType,
    meta?: Record<string, unknown>
  ) => void;
  trackPromptSelected: (
    botId: SphinxChatbotId,
    params: { label: string; query?: string; isDeepResearch?: boolean }
  ) => void;
  trackError: (
    botId: SphinxChatbotId,
    params: { type?: string; message?: string; stage?: string; [key: string]: unknown }
  ) => void;
  trackEmbedEvent: (eventName: SphinxEmbedEventName, meta?: Record<string, unknown>) => void;
  attachMayaConciergeBridge: (targetWindow?: WindowWithSphinx) => boolean;
  getSnapshot: () => SphinxChatbotAnalyticsSnapshot;
  getSummary: () => SphinxChatbotAnalyticsSnapshot['totals'] & { appId: string; sessionId: string; visitorId: string };
  exportReport: () => string;
  flush: (useBeacon?: boolean) => void;
  reset: () => void;
  subscribe: (listener: (snapshot: SphinxChatbotAnalyticsSnapshot) => void) => () => void;
}

class SphinxChatbotAnalyticsEngine implements SphinxChatbotAnalyticsPublicApi {
  private appId: 'sphinx' | 'sphinx_embed' = 'sphinx';
  private endpoint = '';
  private transport: ((url: string, body: unknown, useBeacon?: boolean) => void) | null = null;
  private visitorId = 'v_spx_init';
  private sessionId = 's_spx_init';
  private bots: Record<SphinxChatbotId, BotAnalyticsBucket> = createEmptyBuckets();
  private recentEvents: ChatbotAnalyticsEvent[] = [];
  private openTimers: Partial<Record<SphinxChatbotId, number>> = {};
  private ttsTimers: Partial<Record<SphinxChatbotId, number>> = {};
  private listeners = new Set<(snapshot: SphinxChatbotAnalyticsSnapshot) => void>();
  private initialized = false;
  private exitListenersBound = false;
  private bridgeAttachedWindows = new WeakSet<object>();
  private bridgePollTimer: ReturnType<typeof setInterval> | null = null;
  private bridgePollAttempts = 0;

  constructor() {
    this.hydrateIdentifiersAndState();
  }

  private hydrateIdentifiersAndState(): void {
    const ls = getStorageSafe('local');
    const ss = getStorageSafe('session');

    if (ls) {
      let vid = ls.getItem(STORAGE_KEY_VISITOR_ID);
      if (!vid) {
        vid = makeId('v_spx');
        ls.setItem(STORAGE_KEY_VISITOR_ID, vid);
      }
      this.visitorId = vid;
    } else {
      this.visitorId = makeId('v_spx');
    }

    if (ss) {
      let sid = ss.getItem(STORAGE_KEY_SESSION_ID);
      if (!sid) {
        sid = makeId('s_spx');
        ss.setItem(STORAGE_KEY_SESSION_ID, sid);
      }
      this.sessionId = sid;
    } else {
      this.sessionId = makeId('s_spx');
    }

    if (ls) {
      try {
        const raw = ls.getItem(STORAGE_KEY_SPHINX_BOTS);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<SphinxChatbotAnalyticsSnapshot>;
          if (parsed && parsed.bots && typeof parsed.bots === 'object') {
            const fresh = createEmptyBuckets();
            for (const botId of SPHINX_CHATBOT_IDS) {
              const saved = parsed.bots[botId];
              if (saved && typeof saved === 'object') {
                fresh[botId] = {
                  ...fresh[botId],
                  ...saved,
                  botId,
                  recentTopics: Array.isArray(saved.recentTopics) ? saved.recentTopics.slice(0, MAX_RECENT_TOPICS) : [],
                  topActions: saved.topActions && typeof saved.topActions === 'object' ? { ...saved.topActions } : {},
                };
              }
            }
            this.bots = fresh;
          }
          if (Array.isArray(parsed.recentEvents)) {
            this.recentEvents = parsed.recentEvents.slice(0, MAX_RECENT_EVENTS);
          }
        }
      } catch {
        // Ignore corrupted local analytics store
      }
    }
  }

  private persist(): void {
    const ls = getStorageSafe('local');
    if (!ls) return;
    try {
      ls.setItem(STORAGE_KEY_SPHINX_BOTS, JSON.stringify(this.getSnapshot()));
    } catch {
      // Ignore storage quota errors
    }
  }

  private mirrorFeatureUsage(featureName: string): void {
    const ls = getStorageSafe('local');
    if (!ls) return;
    try {
      const appKey = this.appId;
      const key = `${appKey}::${featureName}`;
      const raw = ls.getItem(STORAGE_KEY_FEATURE_USAGE);
      const features = raw ? (JSON.parse(raw) as Record<string, { app: string; feature: string; count: number; lastUsed: number }>) : {};
      if (!features[key]) {
        features[key] = { app: appKey, feature: featureName, count: 0, lastUsed: 0 };
      }
      features[key].count += 1;
      features[key].lastUsed = Date.now();
      ls.setItem(STORAGE_KEY_FEATURE_USAGE, JSON.stringify(features));
    } catch {
      // Ignore storage errors
    }
  }

  private mirrorAppDwell(seconds: number): void {
    if (seconds <= 0) return;
    const ls = getStorageSafe('local');
    if (!ls) return;
    try {
      const appKey = this.appId;
      const raw = ls.getItem(STORAGE_KEY_APP_DWELL);
      const dwells = raw ? (JSON.parse(raw) as Record<string, { totalSeconds: number; visitCount: number; avgSeconds: number; lastVisited: number }>) : {};
      if (!dwells[appKey]) {
        dwells[appKey] = { totalSeconds: 0, visitCount: 0, avgSeconds: 0, lastVisited: 0 };
      }
      dwells[appKey].totalSeconds += seconds;
      dwells[appKey].visitCount += 1;
      dwells[appKey].avgSeconds = Math.round(dwells[appKey].totalSeconds / dwells[appKey].visitCount);
      dwells[appKey].lastVisited = Date.now();
      ls.setItem(STORAGE_KEY_APP_DWELL, JSON.stringify(dwells));
    } catch {
      // Ignore storage errors
    }
  }

  private recordEvent(
    botId: SphinxChatbotId,
    eventName: string,
    opts?: { latencyMs?: number; querySnippet?: string; metadata?: Record<string, unknown> }
  ): ChatbotAnalyticsEvent {
    const ev: ChatbotAnalyticsEvent = {
      id: makeId('ev'),
      botId,
      appId: this.appId,
      eventName,
      timestamp: new Date().toISOString(),
      ...(typeof opts?.latencyMs === 'number' && Number.isFinite(opts.latencyMs) ? { latencyMs: Math.round(opts.latencyMs) } : {}),
      ...(opts?.querySnippet ? { querySnippet: opts.querySnippet } : {}),
      ...(opts?.metadata ? { metadata: opts.metadata } : {}),
    };
    this.recentEvents = [ev, ...this.recentEvents].slice(0, MAX_RECENT_EVENTS);
    this.bots[botId].lastActiveAt = ev.timestamp;
    this.persist();
    this.notify();
    return ev;
  }

  private notify(): void {
    if (this.listeners.size === 0) return;
    const snap = this.getSnapshot();
    for (const listener of Array.from(this.listeners)) {
      try {
        listener(snap);
      } catch {
        // Ignore subscriber error
      }
    }
  }

  private dispatchRemote(type: 'intent_event' | 'feature_usage' | 'error_incident', payload: Record<string, unknown>, useBeacon = false): void {
    const url = this.endpoint || getAnalyticsIngestUrl();
    const body = {
      type,
      payload: {
        sessionId: this.sessionId,
        visitorId: this.visitorId,
        appId: this.appId,
        appName: this.appId,
        path: typeof window !== 'undefined' && window.location ? window.location.pathname : '/sphinx',
        ...payload,
      },
    };

    if (this.transport) {
      try {
        this.transport(url, body, useBeacon);
      } catch {
        // Ignore custom transport failure
      }
      return;
    }

    if (isLocalDevHost() || typeof fetch === 'undefined') return;
    try {
      const jsonStr = JSON.stringify(body);
      if (useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([jsonStr], { type: 'application/json' });
        if (navigator.sendBeacon(url, blob)) return;
      }
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonStr,
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Non-fatal analytics transport failure
    }
  }

  private exposeGlobals(): void {
    if (typeof window === 'undefined') return;
    const win = window as WindowWithSphinx;
    const existingSphinx = win.sphinx && typeof win.sphinx === 'object' ? win.sphinx : {};
    win.sphinx = {
      ...existingSphinx,
      analytics: this,
      trackOpen: this.trackOpen.bind(this),
      trackClose: this.trackClose.bind(this),
      trackQuery: this.trackQuery.bind(this),
      trackTurnCompleted: this.trackTurnCompleted.bind(this),
      trackActionExecuted: this.trackActionExecuted.bind(this),
      trackVoiceEvent: this.trackVoiceEvent.bind(this),
      trackPromptSelected: this.trackPromptSelected.bind(this),
      trackError: this.trackError.bind(this),
      trackEmbedEvent: this.trackEmbedEvent.bind(this),
      getSnapshot: this.getSnapshot.bind(this),
      getSummary: this.getSummary.bind(this),
      exportReport: this.exportReport.bind(this),
      flush: this.flush.bind(this),
      reset: this.reset.bind(this),
    };
    win.sphinxAnalytics = this;
  }

  private bindExitListeners(): void {
    if (this.exitListenersBound || typeof window === 'undefined' || typeof document === 'undefined') return;
    this.exitListenersBound = true;
    const onHidden = () => {
      if (document.visibilityState === 'hidden') this.flush(true);
    };
    const onPageHide = () => this.flush(true);
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('pagehide', onPageHide);
  }

  init(options?: SphinxAnalyticsInitOptions): SphinxChatbotAnalyticsPublicApi {
    if (options?.appId) this.appId = options.appId;
    if (typeof options?.endpoint === 'string' && options.endpoint.trim()) {
      this.endpoint = options.endpoint.trim();
    }
    if (typeof options?.transport === 'function') {
      this.transport = options.transport;
    } else if (options && 'transport' in options && options.transport === undefined) {
      this.transport = null;
    }

    if (!this.initialized) {
      this.hydrateIdentifiersAndState();
      this.initialized = true;
    }

    this.exposeGlobals();
    this.bindExitListeners();
    return this;
  }

  trackOpen(botId: SphinxChatbotId, meta?: Record<string, unknown>): void {
    const bucket = this.bots[botId];
    if (!bucket) return;
    bucket.opens += 1;
    this.openTimers[botId] = Date.now();
    this.mirrorFeatureUsage('chatbot_open');
    this.recordEvent(botId, 'chatbot_open', { metadata: meta });
    this.dispatchRemote('feature_usage', {
      eventName: 'chatbot_open',
      featureName: 'chatbot_open',
      botId,
      metadata: { appId: this.appId, botId, ...(meta || {}) },
    });
    trackAnalyticsEvent('sphinx_chatbot_open', { bot_id: botId, app_id: this.appId });
  }

  trackClose(botId: SphinxChatbotId, meta?: Record<string, unknown>): void {
    const bucket = this.bots[botId];
    if (!bucket) return;
    bucket.closes += 1;
    const started = this.openTimers[botId];
    let dwellSeconds = 0;
    if (typeof started === 'number' && started > 0) {
      dwellSeconds = Math.max(1, Math.round((Date.now() - started) / 1000));
      bucket.totalDwellSeconds += dwellSeconds;
      this.mirrorAppDwell(dwellSeconds);
      delete this.openTimers[botId];
    }
    this.mirrorFeatureUsage('chatbot_close');
    this.recordEvent(botId, 'chatbot_close', { metadata: { dwellSeconds, ...(meta || {}) } });
    this.dispatchRemote('feature_usage', {
      eventName: 'chatbot_close',
      featureName: 'chatbot_close',
      botId,
      dwellSeconds,
      metadata: { appId: this.appId, botId, dwellSeconds, ...(meta || {}) },
    });
  }

  trackQuery(
    botId: SphinxChatbotId,
    params: {
      query?: string;
      mode?: string;
      deepResearch?: boolean;
      inputMethod?: 'text' | 'voice' | 'quick_prompt' | 'incoming';
      personaId?: string;
      workflowMode?: string;
      vision?: boolean;
      [key: string]: unknown;
    }
  ): void {
    const bucket = this.bots[botId];
    if (!bucket) return;
    const querySnippet = sanitizeText(params?.query, 120);
    bucket.queries += 1;
    if (params?.deepResearch) bucket.deepResearchQueries += 1;
    if (querySnippet && !bucket.recentTopics.includes(querySnippet)) {
      bucket.recentTopics = [querySnippet, ...bucket.recentTopics].slice(0, MAX_RECENT_TOPICS);
    }
    const meta = {
      appId: this.appId,
      botId,
      mode: params?.mode || 'standard',
      deepResearch: Boolean(params?.deepResearch),
      inputMethod: params?.inputMethod || 'text',
      ...(params?.personaId ? { personaId: sanitizeText(params.personaId, 40) } : {}),
      ...(params?.workflowMode ? { workflowMode: sanitizeText(params.workflowMode, 40) } : {}),
      ...(typeof params?.vision === 'boolean' ? { vision: params.vision } : {}),
    };
    this.mirrorFeatureUsage('maya_query');
    this.recordEvent(botId, 'maya_query', { querySnippet: querySnippet || undefined, metadata: meta });
    this.dispatchRemote('intent_event', {
      eventName: 'maya_query',
      botId,
      query: querySnippet,
      mode: meta.mode,
      deepResearch: meta.deepResearch,
      inputMethod: meta.inputMethod,
      metadata: meta,
    });
    trackAnalyticsEvent('sphinx_chatbot_query', {
      bot_id: botId,
      app_id: this.appId,
      deep_research: meta.deepResearch,
      input_method: meta.inputMethod,
    });
  }

  trackTurnCompleted(
    botId: SphinxChatbotId,
    params: {
      latencyMs?: number;
      success?: boolean;
      mode?: string;
      modelUsed?: string;
      sourcesCount?: number;
      actionsCount?: number;
      actionTypes?: string[];
      voiceSpoken?: boolean;
      deepResearch?: boolean;
      [key: string]: unknown;
    } = {}
  ): void {
    const bucket = this.bots[botId];
    if (!bucket) return;
    const isSuccess = params.success !== false;
    const latencyMs = typeof params.latencyMs === 'number' && Number.isFinite(params.latencyMs) && params.latencyMs >= 0
      ? Math.round(params.latencyMs)
      : 0;
    if (isSuccess) {
      bucket.completedTurns += 1;
      if (latencyMs > 0) {
        bucket.totalLatencyMs += latencyMs;
        bucket.avgLatencyMs = Math.round(bucket.totalLatencyMs / bucket.completedTurns);
      }
    } else {
      bucket.failedTurns += 1;
    }
    const actionsCount = Math.max(0, Math.round(Number(params.actionsCount) || 0));
    const meta = {
      appId: this.appId,
      botId,
      success: isSuccess,
      latencyMs,
      mode: params.mode || 'standard',
      ...(params.modelUsed ? { modelUsed: sanitizeText(params.modelUsed, 60) } : {}),
      sourcesCount: Math.max(0, Math.round(Number(params.sourcesCount) || 0)),
      actionsCount,
      ...(Array.isArray(params.actionTypes) ? { actionTypes: params.actionTypes.slice(0, 8) } : {}),
      voiceSpoken: Boolean(params.voiceSpoken),
      deepResearch: Boolean(params.deepResearch),
    };
    this.mirrorFeatureUsage('maya_turn_completed');
    this.recordEvent(botId, 'maya_turn_completed', { latencyMs, metadata: meta });
    this.dispatchRemote('intent_event', {
      eventName: 'maya_turn_completed',
      botId,
      latencyMs,
      success: isSuccess,
      mode: meta.mode,
      modelUsed: meta.modelUsed,
      sourcesCount: meta.sourcesCount,
      actionsCount,
      voiceSpoken: meta.voiceSpoken,
      metadata: meta,
    });
  }

  trackActionExecuted(
    botId: SphinxChatbotId,
    params: {
      actionType?: string;
      actionName?: string;
      ok?: boolean;
      error?: string | null;
      [key: string]: unknown;
    }
  ): void {
    const bucket = this.bots[botId];
    if (!bucket) return;
    const actionKey = sanitizeText(params.actionType || params.actionName || 'unknown_action', 60) || 'unknown_action';
    bucket.actionsExecuted += 1;
    bucket.topActions[actionKey] = (bucket.topActions[actionKey] || 0) + 1;
    const meta = {
      appId: this.appId,
      botId,
      actionType: actionKey,
      ok: params.ok !== false,
      ...(params.error ? { error: sanitizeText(params.error, 140) } : {}),
    };
    this.mirrorFeatureUsage('chatbot_action_executed');
    this.recordEvent(botId, 'chatbot_action_executed', { metadata: meta });
    this.dispatchRemote('feature_usage', {
      eventName: 'chatbot_action_executed',
      featureName: 'chatbot_action_executed',
      botId,
      actionType: actionKey,
      ok: meta.ok,
      metadata: meta,
    });
  }

  trackVoiceEvent(botId: SphinxChatbotId, event: SphinxVoiceEventType, meta?: Record<string, unknown>): void {
    const bucket = this.bots[botId];
    if (!bucket) return;
    bucket.voiceEvents += 1;
    let durationMs: number | undefined;
    if (event === 'tts_start') {
      bucket.ttsSpokenCount += 1;
      this.ttsTimers[botId] = Date.now();
    } else if (event === 'tts_end') {
      const started = this.ttsTimers[botId];
      if (typeof started === 'number' && started > 0) {
        durationMs = Math.max(0, Date.now() - started);
        bucket.ttsTotalDurationMs += durationMs;
        delete this.ttsTimers[botId];
      }
    }
    const payloadMeta = {
      appId: this.appId,
      botId,
      voiceEvent: event,
      ...(typeof durationMs === 'number' ? { durationMs } : {}),
      ...(meta || {}),
    };
    this.mirrorFeatureUsage('chatbot_voice_event');
    this.recordEvent(botId, 'chatbot_voice_event', { metadata: payloadMeta });
    this.dispatchRemote('feature_usage', {
      eventName: 'chatbot_voice_event',
      featureName: 'chatbot_voice_event',
      botId,
      voiceEvent: event,
      ...(typeof durationMs === 'number' ? { durationMs } : {}),
      metadata: payloadMeta,
    });
  }

  trackPromptSelected(
    botId: SphinxChatbotId,
    params: { label: string; query?: string; isDeepResearch?: boolean }
  ): void {
    const bucket = this.bots[botId];
    if (!bucket) return;
    bucket.quickPromptClicks += 1;
    const meta = {
      appId: this.appId,
      botId,
      label: sanitizeText(params.label, 80),
      isDeepResearch: Boolean(params.isDeepResearch),
    };
    this.mirrorFeatureUsage('chatbot_prompt_selected');
    this.recordEvent(botId, 'chatbot_prompt_selected', {
      querySnippet: params.query ? sanitizeText(params.query, 120) : undefined,
      metadata: meta,
    });
    this.dispatchRemote('feature_usage', {
      eventName: 'chatbot_prompt_selected',
      featureName: 'chatbot_prompt_selected',
      botId,
      label: meta.label,
      metadata: meta,
    });
  }

  trackError(
    botId: SphinxChatbotId,
    params: { type?: string; message?: string; stage?: string; [key: string]: unknown }
  ): void {
    const bucket = this.bots[botId];
    if (!bucket) return;
    bucket.errors += 1;
    const errorType = sanitizeText(params.type || 'chatbot_error', 60) || 'chatbot_error';
    const message = sanitizeText(params.message || 'Unknown chatbot error', 240) || 'Unknown chatbot error';
    const meta = {
      appId: this.appId,
      botId,
      stage: sanitizeText(params.stage || 'runtime', 40),
    };
    this.mirrorFeatureUsage('chatbot_error');
    this.recordEvent(botId, 'chatbot_error', { metadata: { type: errorType, message, ...meta } });
    this.dispatchRemote('error_incident', {
      type: errorType,
      message,
      botId,
      app: this.appId,
      world: 'SPHINX',
      metadata: meta,
    });
  }

  trackEmbedEvent(eventName: SphinxEmbedEventName, meta?: Record<string, unknown>): void {
    const cleanMeta = {
      appId: this.appId,
      botId: 'sphinx_embed_widget' as SphinxChatbotId,
      ...(meta || {}),
    };
    this.mirrorFeatureUsage(eventName);
    this.recordEvent('sphinx_embed_widget', eventName, { metadata: cleanMeta });
    this.dispatchRemote('feature_usage', {
      eventName,
      featureName: eventName,
      botId: 'sphinx_embed_widget',
      metadata: cleanMeta,
    });
  }

  attachMayaConciergeBridge(targetWindow?: WindowWithSphinx): boolean {
    const win = targetWindow || (typeof window !== 'undefined' ? (window as WindowWithSphinx) : undefined);
    if (!win) return false;
    const concierge = win.MayaConcierge;
    if (concierge && typeof concierge.on === 'function') {
      if (this.bridgeAttachedWindows.has(concierge)) return true;
      this.bridgeAttachedWindows.add(concierge);
      if (this.bridgePollTimer) {
        clearInterval(this.bridgePollTimer);
        this.bridgePollTimer = null;
      }

      concierge.on('ready', (payload) => {
        this.mirrorFeatureUsage('maya_concierge_ready');
        this.recordEvent('maya_concierge_embed', 'maya_concierge_ready', { metadata: payload || {} });
        this.dispatchRemote('feature_usage', {
          eventName: 'maya_concierge_ready',
          featureName: 'maya_concierge_ready',
          botId: 'maya_concierge_embed',
          metadata: { appId: this.appId, botId: 'maya_concierge_embed', ...(payload || {}) },
        });
      });
      concierge.on('open', (payload) => this.trackOpen('maya_concierge_embed', payload));
      concierge.on('close', (payload) => this.trackClose('maya_concierge_embed', payload));
      concierge.on('speaking-start', (payload) => this.trackVoiceEvent('maya_concierge_embed', 'tts_start', payload));
      concierge.on('speaking-end', (payload) => this.trackVoiceEvent('maya_concierge_embed', 'tts_end', payload));
      concierge.on('query', (payload) =>
        this.trackQuery('maya_concierge_embed', {
          query: typeof payload?.query === 'string' ? payload.query : undefined,
          mode: typeof payload?.workflowMode === 'string' ? payload.workflowMode : 'concierge',
          personaId: typeof payload?.personaId === 'string' ? payload.personaId : undefined,
          workflowMode: typeof payload?.workflowMode === 'string' ? payload.workflowMode : undefined,
          vision: Boolean(payload?.vision),
        })
      );
      concierge.on('turn-completed', (payload) =>
        this.trackTurnCompleted('maya_concierge_embed', {
          latencyMs: typeof payload?.latencyMs === 'number' ? payload.latencyMs : 0,
          success: payload?.success !== false,
          mode: typeof payload?.mode === 'string' ? payload.mode : 'concierge',
          modelUsed: typeof payload?.modelUsed === 'string' ? payload.modelUsed : undefined,
          actionsCount: typeof payload?.actionsCount === 'number' ? payload.actionsCount : 0,
        })
      );
      concierge.on('action-executed', (payload) =>
        this.trackActionExecuted('maya_concierge_embed', {
          actionType: typeof payload?.actionName === 'string' ? payload.actionName : typeof payload?.name === 'string' ? payload.name : 'host_action',
          ok: payload?.ok !== false,
          error: typeof payload?.error === 'string' ? payload.error : null,
        })
      );
      concierge.on('error', (payload) =>
        this.trackError('maya_concierge_embed', {
          type: typeof payload?.type === 'string' ? payload.type : 'maya_concierge_error',
          message: typeof payload?.message === 'string' ? payload.message : 'Embedded Maya error',
          stage: typeof payload?.stage === 'string' ? payload.stage : 'bridge',
        })
      );
      concierge.on('navigate', (payload) => {
        this.mirrorFeatureUsage('maya_concierge_navigate');
        this.recordEvent('maya_concierge_embed', 'maya_concierge_navigate', { metadata: payload || {} });
      });
      concierge.on('stage-visible', (payload) => {
        this.mirrorFeatureUsage('maya_concierge_stage_visible');
        this.recordEvent('maya_concierge_embed', 'maya_concierge_stage_visible', { metadata: payload || {} });
      });
      return true;
    }

    if (!targetWindow && !this.bridgePollTimer && typeof setInterval !== 'undefined') {
      this.bridgePollAttempts = 0;
      this.bridgePollTimer = setInterval(() => {
        this.bridgePollAttempts += 1;
        if (this.attachMayaConciergeBridge() || this.bridgePollAttempts >= 40) {
          if (this.bridgePollTimer) {
            clearInterval(this.bridgePollTimer);
            this.bridgePollTimer = null;
          }
        }
      }, 500);
    }
    return false;
  }

  getSnapshot(): SphinxChatbotAnalyticsSnapshot {
    let opens = 0;
    let queries = 0;
    let deepResearchQueries = 0;
    let completedTurns = 0;
    let failedTurns = 0;
    let totalLatencyMs = 0;
    let actionsExecuted = 0;
    let voiceEvents = 0;
    let ttsSpokenCount = 0;
    let quickPromptClicks = 0;
    let errors = 0;
    let totalDwellSeconds = 0;

    const clonedBots = createEmptyBuckets();
    for (const botId of SPHINX_CHATBOT_IDS) {
      const b = this.bots[botId];
      clonedBots[botId] = {
        ...b,
        recentTopics: [...b.recentTopics],
        topActions: { ...b.topActions },
      };
      opens += b.opens;
      queries += b.queries;
      deepResearchQueries += b.deepResearchQueries;
      completedTurns += b.completedTurns;
      failedTurns += b.failedTurns;
      totalLatencyMs += b.totalLatencyMs;
      actionsExecuted += b.actionsExecuted;
      voiceEvents += b.voiceEvents;
      ttsSpokenCount += b.ttsSpokenCount;
      quickPromptClicks += b.quickPromptClicks;
      errors += b.errors;
      totalDwellSeconds += b.totalDwellSeconds;
    }

    return {
      appId: this.appId,
      visitorId: this.visitorId,
      sessionId: this.sessionId,
      updatedAt: new Date().toISOString(),
      totals: {
        opens,
        queries,
        deepResearchQueries,
        completedTurns,
        failedTurns,
        avgLatencyMs: completedTurns > 0 ? Math.round(totalLatencyMs / completedTurns) : 0,
        actionsExecuted,
        voiceEvents,
        ttsSpokenCount,
        quickPromptClicks,
        errors,
        totalDwellSeconds,
      },
      bots: clonedBots,
      recentEvents: this.recentEvents.map((e) => ({ ...e })),
    };
  }

  getSummary(): SphinxChatbotAnalyticsSnapshot['totals'] & { appId: string; sessionId: string; visitorId: string } {
    const snap = this.getSnapshot();
    return {
      appId: snap.appId,
      sessionId: snap.sessionId,
      visitorId: snap.visitorId,
      ...snap.totals,
    };
  }

  exportReport(): string {
    return JSON.stringify(this.getSnapshot(), null, 2);
  }

  flush(useBeacon = false): void {
    const now = Date.now();
    let flushedAny = false;
    for (const botId of SPHINX_CHATBOT_IDS) {
      const started = this.openTimers[botId];
      if (typeof started === 'number' && started > 0) {
        const deltaSec = Math.max(1, Math.round((now - started) / 1000));
        this.bots[botId].totalDwellSeconds += deltaSec;
        this.mirrorAppDwell(deltaSec);
        this.openTimers[botId] = now;
        flushedAny = true;
      }
    }
    this.persist();
    if (flushedAny) {
      const summary = this.getSummary();
      this.dispatchRemote(
        'feature_usage',
        {
          eventName: 'chatbot_session_flush',
          featureName: 'chatbot_session_flush',
          metadata: summary,
        },
        useBeacon
      );
    }
  }

  reset(): void {
    this.bots = createEmptyBuckets();
    this.recentEvents = [];
    this.openTimers = {};
    this.ttsTimers = {};
    const ls = getStorageSafe('local');
    if (ls) {
      try {
        ls.removeItem(STORAGE_KEY_SPHINX_BOTS);
      } catch {
        // ignore
      }
    }
    this.notify();
  }

  subscribe(listener: (snapshot: SphinxChatbotAnalyticsSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const sphinxChatbotAnalytics = new SphinxChatbotAnalyticsEngine();
export default sphinxChatbotAnalytics;
