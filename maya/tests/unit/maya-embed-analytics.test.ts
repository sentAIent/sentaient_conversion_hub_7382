import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  MAYA_EMBED_EVENTS_STORAGE_KEY,
  MAX_LOCAL_EVENTS,
  HEARTBEAT_INTERVAL_MS,
  aggregateMayaEmbedEvents,
  createMayaEmbedAnalyticsTracker,
  detectMayaEmbedSource,
  loadLocalMayaEmbedEvents,
  recordMayaEmbedStandaloneEvent,
  resolveMayaEmbedSourceLabel,
} from '../../../src/services/mayaEmbedAnalytics.js';
import ingestModule from '../../../netlify/functions/analytics-ingest.js';
import backendSec from '../../../netlify/functions/_security.js';
import ComprehensiveAnalytics from '../../../src/services/ComprehensiveAnalytics.js';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => map.clear(),
    get length() {
      return map.size;
    },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
  };
}

describe('Maya Embedded Chatbot Analytics', () => {
  let localStore: ReturnType<typeof createMemoryStorage>;
  let sessionStore: ReturnType<typeof createMemoryStorage>;

  beforeEach(() => {
    localStore = createMemoryStorage();
    sessionStore = createMemoryStorage();
    (globalThis as Record<string, unknown>).localStorage = localStore;
    (globalThis as Record<string, unknown>).sessionStorage = sessionStore;
    backendSec.resetRateLimiterForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('detects embed sources and formats labels accurately', () => {
    expect(detectMayaEmbedSource({ embedded: false, appId: 'sentaient' })).toBe('sentaient_site');
    expect(detectMayaEmbedSource({ embedded: false, appId: 'sphinx' })).toBe('first_party_embed');
    expect(detectMayaEmbedSource({ embedded: true, isFirstPartyVerified: true, appId: 'mindwave' })).toBe('first_party_embed');
    expect(detectMayaEmbedSource({ embedded: true, isExternalClient: true })).toBe('external_embed');
    expect(detectMayaEmbedSource({ embedded: true, isExternalClient: false })).toBe('standalone_studio');

    expect(resolveMayaEmbedSourceLabel('sentaient_site')).toBe('sentAIent.com');
    expect(resolveMayaEmbedSourceLabel('first_party_embed')).toBe('14-App Ecosystem');
    expect(resolveMayaEmbedSourceLabel('external_embed')).toBe('External Client Site');
    expect(resolveMayaEmbedSourceLabel('standalone_studio')).toBe('Maya Studio');
  });

  it('delivers events across all 5 channels, caps ring buffer at 500, and tracks heartbeat + beacon flush', () => {
    vi.useFakeTimers();
    const fetchCalls: Array<{ url: string; init: RequestInit }> = [];
    const beaconCalls: Array<{ url: string; body: unknown }> = [];
    const bridgeCalls: Array<{ type: string; payload: unknown }> = [];
    const localFeatureCalls: Array<{ name: string; payload: unknown }> = [];
    const gtagCalls: Array<unknown[]> = [];

    const mockFetch = vi.fn(async (url: string, init: RequestInit) => {
      fetchCalls.push({ url, init });
      return { ok: true };
    });
    const mockBeacon = vi.fn((url: string, body: unknown) => {
      beaconCalls.push({ url, body });
      return true;
    });

    const tracker = createMayaEmbedAnalyticsTracker({
      embedSource: 'first_party_embed',
      appId: 'sphinx',
      siteName: 'Maya • Sphinx',
      hostOrigin: 'https://sphinx.sentaient.com',
      hostPath: '/deals/123',
      analyticsOrigin: 'https://sentaient.com',
      launcherPosition: 'bottom-right',
      avatarId: 'maya-default',
      workflowMode: 'concierge',
      language: 'en-US',
      localStorage: localStore,
      sessionStorage: sessionStore,
      fetchFn: mockFetch,
      sendBeaconFn: mockBeacon,
      gtagFn: (...args: unknown[]) => gtagCalls.push(args),
      onBridgeEmit: (type: string, payload: unknown) => bridgeCalls.push({ type, payload }),
      onLocalFeature: (name: string, payload: unknown) => localFeatureCalls.push({ name, payload }),
    });

    expect(tracker.sessionId).toMatch(/^s_/);
    expect(tracker.visitorId).toMatch(/^v_/);
    expect(tracker.ingestUrl).toBe('https://sentaient.com/.netlify/functions/analytics-ingest');

    tracker.track('maya_embed_loaded', { trigger: 'iframe_mount' });
    expect(localFeatureCalls).toHaveLength(1);
    expect(bridgeCalls).toHaveLength(1);
    expect(bridgeCalls[0].type).toBe('maya:analytics');
    expect(gtagCalls).toHaveLength(1);
    expect(fetchCalls).toHaveLength(1);

    const sentBody = JSON.parse(String(fetchCalls[0].init.body));
    expect(sentBody.type).toBe('maya_embed_event');
    expect(sentBody.payload.eventName).toBe('maya_embed_loaded');
    expect(sentBody.payload.appId).toBe('sphinx');
    expect(sentBody.payload.hostDomain).toBe('sphinx.sentaient.com');

    // Heartbeat & engagement flush
    tracker.startEngagementSession();
    vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);
    const storedAfterHb = loadLocalMayaEmbedEvents(localStore);
    expect(storedAfterHb.some((e) => e.eventName === 'maya_session_heartbeat' && e.activeSecondsDelta === 30)).toBe(true);

    // Flush via beacon on dispose after 15 more seconds
    vi.advanceTimersByTime(15_000);
    tracker.dispose();
    expect(beaconCalls.length).toBeGreaterThanOrEqual(1);
    const storedAfterDispose = loadLocalMayaEmbedEvents(localStore);
    expect(storedAfterDispose.some((e) => e.eventName === 'maya_session_flush' && e.activeSecondsDelta === 15)).toBe(true);

    // Ring buffer capped at MAX_LOCAL_EVENTS (500)
    for (let i = 0; i < MAX_LOCAL_EVENTS + 25; i += 1) {
      recordMayaEmbedStandaloneEvent('maya_query', { appId: 'sphinx', detail: `q_${i}` }, {
        localStorage: localStore,
        sessionStorage: sessionStore,
        sendRemote: false,
      });
    }
    const capped = JSON.parse(localStore.getItem(MAYA_EMBED_EVENTS_STORAGE_KEY) || '[]');
    expect(capped).toHaveLength(MAX_LOCAL_EVENTS);
  });

  it('produces exact parity between client aggregateMayaEmbedEvents and server analytics-ingest aggregateMayaEmbed', async () => {
    const sampleEvents = [
      {
        eventName: 'maya_embed_impression',
        sessionId: 'sess_1',
        embedSource: 'first_party_embed',
        appId: 'sphinx',
        hostOrigin: 'https://sphinx.sentaient.com',
        hostDomain: 'sphinx.sentaient.com',
        launcherPosition: 'bottom-right',
        launcherState: 'expanded',
        timestamp: '2026-12-24T12:00:00.000Z',
      },
      {
        eventName: 'maya_launcher_minimized',
        sessionId: 'sess_1',
        embedSource: 'first_party_embed',
        appId: 'sphinx',
        hostOrigin: 'https://sphinx.sentaient.com',
        hostDomain: 'sphinx.sentaient.com',
        launcherPosition: 'bottom-right',
        launcherState: 'minimized',
        timestamp: '2026-12-24T12:00:10.000Z',
      },
      {
        eventName: 'maya_launcher_expanded',
        sessionId: 'sess_1',
        embedSource: 'first_party_embed',
        appId: 'sphinx',
        hostOrigin: 'https://sphinx.sentaient.com',
        hostDomain: 'sphinx.sentaient.com',
        launcherPosition: 'bottom-right',
        launcherState: 'expanded',
        timestamp: '2026-12-24T12:00:20.000Z',
      },
      {
        eventName: 'maya_embed_opened',
        sessionId: 'sess_1',
        embedSource: 'first_party_embed',
        appId: 'sphinx',
        hostOrigin: 'https://sphinx.sentaient.com',
        hostDomain: 'sphinx.sentaient.com',
        avatarId: 'avatar-a',
        launcherPosition: 'bottom-right',
        launcherState: 'expanded',
        timestamp: '2026-12-24T12:00:25.000Z',
      },
      {
        eventName: 'maya_turn_completed',
        sessionId: 'sess_1',
        embedSource: 'first_party_embed',
        appId: 'sphinx',
        hostOrigin: 'https://sphinx.sentaient.com',
        hostDomain: 'sphinx.sentaient.com',
        avatarId: 'avatar-a',
        workflowMode: 'concierge',
        language: 'en-US',
        latencyMs: 400,
        voiceUsed: true,
        visionUsed: false,
        timestamp: '2026-12-24T12:00:35.000Z',
      },
      {
        eventName: 'maya_session_heartbeat',
        sessionId: 'sess_1',
        embedSource: 'first_party_embed',
        appId: 'sphinx',
        hostOrigin: 'https://sphinx.sentaient.com',
        hostDomain: 'sphinx.sentaient.com',
        activeSecondsDelta: 30,
        timestamp: '2026-12-24T12:00:55.000Z',
      },
      {
        eventName: 'maya_embed_impression',
        sessionId: 'sess_2',
        embedSource: 'external_embed',
        appId: 'external',
        hostOrigin: 'https://acme-client.com',
        hostDomain: 'acme-client.com',
        launcherPosition: 'bottom-left',
        launcherState: 'expanded',
        timestamp: '2026-12-24T12:01:00.000Z',
      },
      {
        eventName: 'maya_embed_opened',
        sessionId: 'sess_2',
        embedSource: 'external_embed',
        appId: 'external',
        hostOrigin: 'https://acme-client.com',
        hostDomain: 'acme-client.com',
        avatarId: 'avatar-b',
        timestamp: '2026-12-24T12:01:05.000Z',
      },
      {
        eventName: 'maya_turn_completed',
        sessionId: 'sess_2',
        embedSource: 'external_embed',
        appId: 'external',
        hostOrigin: 'https://acme-client.com',
        hostDomain: 'acme-client.com',
        avatarId: 'avatar-b',
        workflowMode: 'sales',
        language: 'es-ES',
        latencyMs: 600,
        voiceUsed: false,
        visionUsed: true,
        timestamp: '2026-12-24T12:01:12.000Z',
      },
      {
        eventName: 'maya_lead_captured',
        sessionId: 'sess_2',
        embedSource: 'external_embed',
        appId: 'external',
        hostOrigin: 'https://acme-client.com',
        hostDomain: 'acme-client.com',
        timestamp: '2026-12-24T12:01:20.000Z',
      },
      {
        eventName: 'maya_demo_clicked',
        sessionId: 'sess_2',
        embedSource: 'external_embed',
        appId: 'external',
        hostOrigin: 'https://acme-client.com',
        hostDomain: 'acme-client.com',
        timestamp: '2026-12-24T12:01:22.000Z',
      },
      {
        eventName: 'maya_studio_link_clicked',
        sessionId: 'sess_1',
        embedSource: 'first_party_embed',
        appId: 'sphinx',
        hostOrigin: 'https://sphinx.sentaient.com',
        hostDomain: 'sphinx.sentaient.com',
        timestamp: '2026-12-24T12:01:25.000Z',
      },
      {
        eventName: 'maya_snippet_copied',
        sessionId: 'sess_3',
        embedSource: 'sentaient_site',
        appId: 'mindwave',
        hostOrigin: 'https://sentaient.com',
        hostDomain: 'sentaient.com',
        timestamp: '2026-12-24T12:01:30.000Z',
      },
      {
        eventName: 'maya_session_flush',
        sessionId: 'sess_2',
        embedSource: 'external_embed',
        appId: 'external',
        hostOrigin: 'https://acme-client.com',
        hostDomain: 'acme-client.com',
        activeSecondsDelta: 60,
        timestamp: '2026-12-24T12:02:00.000Z',
      },
    ];

    const clientAgg = aggregateMayaEmbedEvents(sampleEvents);
    const serverRows = sampleEvents.map((ev) => ({
      event_type: 'maya_embed_event',
      session_id: ev.sessionId,
      created_at: ev.timestamp,
      payload: ev,
    }));
    const serverAgg = ingestModule._test.aggregateMayaEmbed(serverRows);
    const remoteAgg = ingestModule._test.aggregateRemoteData([], serverRows);

    expect(clientAgg).toEqual(serverAgg);
    expect(clientAgg.totalImpressions).toBe(2);
    expect(clientAgg.totalOpens).toBe(2);
    expect(clientAgg.openRatePct).toBe(100);
    expect(clientAgg.totalMinimizes).toBe(1);
    expect(clientAgg.totalExpands).toBe(1);
    expect(clientAgg.totalTurns).toBe(2);
    expect(clientAgg.totalVoiceTurns).toBe(1);
    expect(clientAgg.totalVisionTurns).toBe(1);
    expect(clientAgg.avgLatencyMs).toBe(500);
    expect(clientAgg.totalActiveSeconds).toBe(90);
    expect(clientAgg.avgSessionActiveSeconds).toBe(30);
    expect(clientAgg.totalLeads).toBe(1);
    expect(clientAgg.totalDemoClicks).toBe(1);
    expect(clientAgg.studioClickthroughs).toBe(1);
    expect(clientAgg.snippetCopies).toBe(1);
    expect(clientAgg.uniqueHosts).toBe(3);
    expect(clientAgg.uniqueSessions).toBe(3);

    expect(remoteAgg.kpis.mayaEmbedImpressions).toBe(2);
    expect(remoteAgg.kpis.mayaEmbedOpens).toBe(2);
    expect(remoteAgg.kpis.mayaEmbedTurns).toBe(2);
    expect(remoteAgg.kpis.mayaEmbedActiveSeconds).toBe(90);
    expect(remoteAgg.kpis.mayaEmbedActiveHosts).toBe(3);
    expect(remoteAgg.kpis.mayaEmbedLeads).toBe(1);
    expect(remoteAgg.mayaEmbed).toEqual(clientAgg);

    // POST handler accepts maya_embed_event cleanly
    const postRes = await ingestModule.handler({
      httpMethod: 'POST',
      headers: { origin: 'https://acme-client.com' },
      body: JSON.stringify({
        type: 'maya_embed_event',
        payload: sampleEvents[0],
      }),
    });
    expect(postRes.statusCode).toBe(200);
    const postJson = JSON.parse(postRes.body);
    expect(postJson.success).toBe(true);
  });

  it('keeps public/maya-concierge.js and maya/public/maya-concierge.js byte-for-byte identical with analytics hooks', () => {
    const rootScript = fs.readFileSync(path.resolve(__dirname, '../../../public/maya-concierge.js'), 'utf8');
    const mayaScript = fs.readFileSync(path.resolve(__dirname, '../../public/maya-concierge.js'), 'utf8');
    expect(rootScript).toBe(mayaScript);

    for (const marker of [
      'maya_embed_event',
      'maya_embed_impression',
      'maya_embed_opened',
      'maya_embed_closed',
      'maya_launcher_minimized',
      'maya_launcher_expanded',
      'maya_launcher_placement_changed',
      'maya_proactive_nudge_shown',
      'embedSource',
      'hostPath',
      'maya:analytics',
      "ev.data.type === 'maya:resize'",
      "ev.data.type === 'maya:close'",
    ]) {
      expect(rootScript).toContain(marker);
    }
  });

  it('includes Maya Embed Usage section in ComprehensiveAnalytics Daily Digest HTML', () => {
    recordMayaEmbedStandaloneEvent(
      'maya_embed_impression',
      {
        appId: 'sphinx',
        embedSource: 'first_party_embed',
        hostOrigin: 'https://sphinx.sentaient.com',
        hostDomain: 'sphinx.sentaient.com',
      },
      { localStorage: localStore, sessionStorage: sessionStore, sendRemote: false }
    );
    recordMayaEmbedStandaloneEvent(
      'maya_turn_completed',
      {
        appId: 'sphinx',
        embedSource: 'first_party_embed',
        hostOrigin: 'https://sphinx.sentaient.com',
        hostDomain: 'sphinx.sentaient.com',
        latencyMs: 320,
      },
      { localStorage: localStore, sessionStorage: sessionStore, sendRemote: false }
    );

    const html = ComprehensiveAnalytics.generateDailyEmailHtml('test@sentaient.com');
    expect(html).toContain('Maya Embed Usage');
    expect(html).toContain('sphinx.sentaient.com');
    expect(html).toContain('320ms');
  });
});
