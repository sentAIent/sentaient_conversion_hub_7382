import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MINDWAVE_EMBED_MODES,
  MINDWAVE_TOP_PRESETS,
  MINDWAVE_TOP_SOUNDSCAPES,
  MINDWAVE_TOP_VISUALS,
  MINDWAVE_AUDIO_MODES,
  MINDWAVE_TIMER_OPTIONS,
  formatSessionClock,
  generateMindWaveEmbedSnippet,
  getBrainwaveBandLabel,
  getMindWavePresetById,
  getMindWaveVisualById,
  parseAllowedOrigins,
  resolveMindWaveEmbedConfig,
  sanitizeWindowMode,
} from '../src/mindwave/embedPresets.js';
import { MindWaveEmbedAudioEngine } from '../src/mindwave/embedAudioEngine.js';
import {
  createMindWaveVisualState,
  renderMindWaveVisualFrame,
} from '../src/mindwave/embedVisualEngine.js';
import {
  MINDWAVE_EMBED_EVENTS_STORAGE_KEY,
  aggregateMindWaveEmbedEvents,
  createMindWaveAnalyticsTracker,
  resolveEmbedSourceLabel,
} from '../src/mindwave/embedAnalytics.js';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const ROOT = process.cwd();

function createMockAudioContextClass() {
  const createdNodes = [];
  class MockParam {
    constructor(val = 0) {
      this.value = val;
      this.calls = [];
    }
    setValueAtTime(v, t) {
      this.value = v;
      this.calls.push(['setValueAtTime', v, t]);
    }
    setTargetAtTime(v, t, tc) {
      this.value = v;
      this.calls.push(['setTargetAtTime', v, t, tc]);
    }
    exponentialRampToValueAtTime(v, t) {
      this.value = v;
      this.calls.push(['exponentialRampToValueAtTime', v, t]);
    }
    cancelScheduledValues(t) {
      this.calls.push(['cancelScheduledValues', t]);
    }
  }
  class MockNode {
    constructor(kind) {
      this.kind = kind;
      this.connected = [];
      this.started = false;
      this.stopped = false;
      this.disconnected = false;
      this.gain = new MockParam(1);
      this.frequency = new MockParam(200);
      this.Q = new MockParam(1);
      this.threshold = new MockParam(-16);
      this.knee = new MockParam(18);
      this.ratio = new MockParam(4);
      createdNodes.push(this);
    }
    connect(target) {
      this.connected.push(target);
      return target;
    }
    disconnect() {
      this.disconnected = true;
    }
    start() {
      this.started = true;
    }
    stop() {
      this.stopped = true;
    }
  }
  class MockAudioContext {
    constructor() {
      this.sampleRate = 44100;
      this.currentTime = 1.5;
      this.state = 'suspended';
      this.destination = new MockNode('destination');
      this.closed = false;
      this.resumed = false;
    }
    resume() {
      this.resumed = true;
      this.state = 'running';
      return Promise.resolve();
    }
    close() {
      this.closed = true;
      this.state = 'closed';
      return Promise.resolve();
    }
    createGain() {
      return new MockNode('gain');
    }
    createOscillator() {
      return new MockNode('osc');
    }
    createBiquadFilter() {
      return new MockNode('filter');
    }
    createChannelMerger() {
      return new MockNode('merger');
    }
    createDynamicsCompressor() {
      return new MockNode('compressor');
    }
    createBufferSource() {
      return new MockNode('bufferSource');
    }
    createBuffer(channels, length, sampleRate) {
      const chans = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData(idx) {
          return chans[idx];
        },
      };
    }
  }
  return { MockAudioContext, createdNodes };
}

function createMockCanvasCtx() {
  const ops = [];
  const grad = { addColorStop: () => {} };
  return {
    ops,
    clearRect: (...args) => ops.push(['clearRect', ...args]),
    fillRect: (...args) => ops.push(['fillRect', ...args]),
    beginPath: () => ops.push(['beginPath']),
    closePath: () => ops.push(['closePath']),
    moveTo: (...args) => ops.push(['moveTo', ...args]),
    lineTo: (...args) => ops.push(['lineTo', ...args]),
    stroke: () => ops.push(['stroke']),
    fill: () => ops.push(['fill']),
    save: () => ops.push(['save']),
    restore: () => ops.push(['restore']),
    translate: (...args) => ops.push(['translate', ...args]),
    rotate: (...args) => ops.push(['rotate', ...args]),
    arc: (...args) => ops.push(['arc', ...args]),
    ellipse: (...args) => ops.push(['ellipse', ...args]),
    fillText: (...args) => ops.push(['fillText', ...args]),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
  };
}

test('MindWave embed catalogs and lookup helpers cover top presets, soundscapes, and visuals', () => {
  assert.deepEqual(MINDWAVE_EMBED_MODES, ['minimized', 'compact', 'fullscreen']);
  assert.equal(MINDWAVE_TOP_PRESETS.length, 6);
  assert.equal(MINDWAVE_TOP_SOUNDSCAPES.length, 6);
  assert.equal(MINDWAVE_TOP_VISUALS.length, 6);
  assert.equal(MINDWAVE_AUDIO_MODES.length, 3);
  assert.ok(MINDWAVE_TIMER_OPTIONS.includes(0));

  for (const preset of MINDWAVE_TOP_PRESETS) {
    assert.ok(preset.id && preset.label && preset.baseHz > 0 && preset.beatHz > 0);
    assert.ok(MINDWAVE_TOP_VISUALS.some((v) => v.id === preset.visual));
    for (const sc of preset.soundscapes) {
      assert.ok(MINDWAVE_TOP_SOUNDSCAPES.some((s) => s.id === sc));
    }
  }

  assert.equal(getMindWavePresetById('deep-sleep').id, 'deep-sleep');
  assert.equal(getMindWavePresetById('unknown-preset').id, MINDWAVE_TOP_PRESETS[0].id);
  assert.equal(getMindWaveVisualById('mandala').id, 'mandala');
  assert.equal(getMindWaveVisualById('nonexistent').id, MINDWAVE_TOP_VISUALS[0].id);

  assert.equal(getBrainwaveBandLabel(2.5), 'Delta');
  assert.equal(getBrainwaveBandLabel(6), 'Theta');
  assert.equal(getBrainwaveBandLabel(7.83), 'Schumann');
  assert.equal(getBrainwaveBandLabel(10), 'Alpha');
  assert.equal(getBrainwaveBandLabel(20), 'Beta');
  assert.equal(getBrainwaveBandLabel(40), 'Gamma');

  assert.equal(sanitizeWindowMode('maximize'), 'fullscreen');
  assert.equal(sanitizeWindowMode('logo'), 'minimized');
  assert.equal(sanitizeWindowMode('restore'), 'compact');
  assert.equal(sanitizeWindowMode('invalid', 'compact'), 'compact');

  assert.deepEqual(parseAllowedOrigins('https://a.com, https://b.com'), ['https://a.com', 'https://b.com']);
  assert.equal(formatSessionClock(0), '00:00');
  assert.equal(formatSessionClock(125), '02:05');
});

test('resolveMindWaveEmbedConfig and generateMindWaveEmbedSnippet sanitize inputs safely', () => {
  const cfg = resolveMindWaveEmbedConfig({
    preset: 'temple-zen',
    visual: 'galaxy',
    mode: 'full',
    position: 'bottom-right',
    accentColor: '#a855f7',
    bottomOffset: 999,
    audioMode: 'isochronic',
    allowedOrigins: 'https://sentaient.com,https://app.sentaient.com',
  });
  assert.equal(cfg.presetId, 'temple-zen');
  assert.equal(cfg.visualId, 'galaxy');
  assert.equal(cfg.mode, 'fullscreen');
  assert.equal(cfg.position, 'bottom-right');
  assert.equal(cfg.accentColor, '#a855f7');
  assert.equal(cfg.bottomOffset, 240);
  assert.equal(cfg.audioMode, 'isochronic');
  assert.equal(cfg.allowedOrigins.length, 2);
  assert.equal(resolveMindWaveEmbedConfig({}).beatSync, false);
  assert.equal(resolveMindWaveEmbedConfig({ beatSync: true }).beatSync, true);

  const snippet = generateMindWaveEmbedSnippet('https://sentaient.com/', {
    preset: 'temple-zen',
    visual: 'mandala',
    mode: 'minimized',
    position: 'bottom-left',
    accentColor: '#a855f7',
  });
  assert.match(snippet, /https:\/\/sentaient\.com\/mindwave-embed\.js/);
  assert.match(snippet, /data-mindwave-preset="temple-zen"/);
  assert.match(snippet, /data-mindwave-visual="mandala"/);
  assert.match(snippet, /data-mindwave-mode="minimized"/);
  assert.match(snippet, /data-mindwave-position="bottom-left"/);
  assert.match(snippet, /data-mindwave-color="#a855f7"/);
});

test('MindWaveEmbedAudioEngine supports full lifecycle, all 3 audio modes, and all 6 soundscapes', () => {
  const { MockAudioContext } = createMockAudioContextClass();
  const engine = new MindWaveEmbedAudioEngine({
    AudioContextCtor: MockAudioContext,
    disableBroadcast: true,
    presetId: 'deep-focus',
  });

  assert.equal(engine.isPlaying, false);
  assert.equal(engine.getLevel(), 0);

  assert.equal(engine.start(), true);
  assert.equal(engine.isPlaying, true);
  assert.ok(engine.carrierNodes.length > 0);
  assert.ok(engine.activeSoundscapes.has('rain'));
  assert.ok(engine.getLevel(engine.startedAt + 250) > 0);

  // Switch audio modes while playing
  engine.setAudioMode('isochronic');
  assert.equal(engine.audioMode, 'isochronic');
  assert.ok(engine.carrierNodes.length > 0);

  engine.setAudioMode('mono');
  assert.equal(engine.audioMode, 'mono');
  assert.ok(engine.carrierNodes.length > 0);

  // Engage all 6 procedural soundscapes
  const allSoundscapes = MINDWAVE_TOP_SOUNDSCAPES.map((s) => s.id);
  engine.setSoundscapes(allSoundscapes);
  for (const id of allSoundscapes) {
    assert.ok(engine.activeSoundscapes.has(id), `Expected soundscape "${id}" to be active`);
  }

  // Toggle one off
  assert.equal(engine.toggleSoundscape('bells'), false);
  assert.equal(engine.activeSoundscapes.has('bells'), false);

  // Adjust frequencies & volumes
  engine.setFrequencies(432, 7.83);
  assert.equal(engine.baseHz, 432);
  assert.equal(engine.beatHz, 7.83);

  engine.setMasterVolume(0.5);
  assert.equal(engine.masterVolume, 0.5);
  engine.setBeatsVolume(0.3);
  assert.equal(engine.beatsVolume, 0.3);
  engine.setAtmosVolume(0.8);
  assert.equal(engine.atmosVolume, 0.8);

  // Apply preset switch
  engine.setPreset('deep-sleep');
  assert.equal(engine.baseHz, 120);
  assert.equal(engine.beatHz, 2.5);
  assert.ok(engine.activeSoundscapes.has('wind'));

  // Stop & dispose cleanly
  const ctx = engine.ctx;
  engine.stop();
  assert.equal(engine.isPlaying, false);
  assert.equal(engine.activeSoundscapes.size, 0);
  assert.equal(engine.carrierNodes.length, 0);

  engine.dispose();
  assert.equal(ctx.closed, true);
  assert.equal(engine.ctx, null);
});

test('renderMindWaveVisualFrame draws all 6 visual modes cleanly without throwing', () => {
  const visualState = createMindWaveVisualState();
  for (const vis of MINDWAVE_TOP_VISUALS) {
    const ctx = createMockCanvasCtx();
    renderMindWaveVisualFrame(ctx, 404, 196, {
      visualId: vis.id,
      time: 2.5,
      level: 0.7,
      beatSync: true,
      accentColor: '#22d3ee',
      visualState,
    });
    assert.ok(ctx.ops.length > 5, `Visual "${vis.id}" should issue draw operations`);
  }
});

test('Embed widget, page, drop-in script, route, and Netlify CORS configs satisfy contracts', () => {
  const widgetSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/ecosystem/MindWaveEmbedWidget.jsx'),
    'utf8'
  );
  // Ensure native minimize does NOT unmount the window (so Web Audio keeps playing!)
  assert.doesNotMatch(widgetSrc, /if\s*\(\s*isMinimized\s*&&\s*!embedded\s*\)\s*\{\s*return\s+null;/);
  assert.match(widgetSrc, /isHiddenInNativeMode/);
  assert.match(widgetSrc, /if\s*\(\s*isMinimized\s*\)\s*return\s+undefined;/);
  assert.match(widgetSrc, /export function MindWaveLauncherButton/);
  assert.match(widgetSrc, /export function MindWaveEmbedWindow/);
  assert.match(widgetSrc, /export default function SentaientMindWaveEmbed/);
  assert.match(widgetSrc, /mindwave-logo-clean\.png/);

  const pageSrc = fs.readFileSync(path.join(ROOT, 'src/pages/MindWaveEmbedPage.jsx'), 'utf8');
  assert.match(pageSrc, /isOriginAllowed/);
  assert.match(pageSrc, /channelToken/);
  assert.match(pageSrc, /mindwave:set-mode/);
  assert.match(pageSrc, /mindwave:set-preset/);
  assert.match(pageSrc, /mindwave:set-visual/);
  assert.match(pageSrc, /mindwave:toggle-play/);
  assert.match(pageSrc, /mindwave:set-volume/);
  assert.match(pageSrc, /mindwave:ready/);

  const scriptSrc = fs.readFileSync(path.join(ROOT, 'public/mindwave-embed.js'), 'utf8');
  assert.match(scriptSrc, /__mindwaveEmbedMounted/);
  assert.match(scriptSrc, /window\.MindWaveEmbed\s*=/);
  assert.match(scriptSrc, /sentaient-mindwave-embed-root/);
  assert.match(scriptSrc, /sentaient-maya-embed-root/);
  assert.match(scriptSrc, /\/embed\/mindwave\?/);
  assert.match(scriptSrc, /mindwave-logo-clean\.png/);
  assert.match(scriptSrc, /ev\.origin !== hostOrigin/);
  assert.match(scriptSrc, /KEEPING the iframe alive/);

  const routesSrc = fs.readFileSync(path.join(ROOT, 'src/Routes.jsx'), 'utf8');
  assert.match(routesSrc, /path="\/embed\/mindwave"/);
  assert.match(routesSrc, /MindWaveEmbedPage/);

  const netlifySrc = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');
  assert.match(netlifySrc, /for = "\/mindwave-embed\.js"/);
  assert.match(netlifySrc, /path = "\/mindwave-embed\.js"/);

  const corsEdgeSrc = fs.readFileSync(
    path.join(ROOT, 'netlify/edge-functions/concierge-cors.js'),
    'utf8'
  );
  assert.match(corsEdgeSrc, /\/mindwave-embed\.js/);

  // New global installation & cross-site analytics contracts
  assert.match(widgetSrc, /data-tint-exempt="mindwave-embed"/);
  assert.match(widgetSrc, /createMindWaveAnalyticsTracker/);
  assert.match(widgetSrc, /mindwave_embed_loaded/);
  assert.match(widgetSrc, /mindwave_mode_changed/);
  assert.match(widgetSrc, /mindwave_play_started/);
  assert.match(widgetSrc, /mindwave_play_paused/);
  assert.match(widgetSrc, /mindwave_preset_selected/);
  assert.match(widgetSrc, /mindwave_visual_selected/);
  assert.match(widgetSrc, /mindwave_soundscape_toggled/);
  assert.match(widgetSrc, /mindwave_snippet_copied/);

  assert.match(scriptSrc, /mindwave_embed_impression/);
  assert.match(scriptSrc, /embedSource=/);
  assert.match(scriptSrc, /hostPath=/);
  assert.match(scriptSrc, /mindwave:analytics/);

  assert.match(routesSrc, /GlobalMindWaveHost/);
  assert.match(routesSrc, /SentaientMindWaveEmbed/);
  assert.match(routesSrc, /embedSource:\s*'sentaient_site'/);

  const dashboardSrc = fs.readFileSync(
    path.join(ROOT, 'src/pages/analytics/AdminAnalyticsDashboard.jsx'),
    'utf8'
  );
  assert.match(dashboardSrc, /id:\s*'mindwave_embed'/);
  assert.match(dashboardSrc, /Utilization by Host Domain/);
  assert.match(dashboardSrc, /Recent MindWave Embed Events/);

  const ingestSrc = fs.readFileSync(
    path.join(ROOT, 'netlify/functions/analytics-ingest.js'),
    'utf8'
  );
  assert.match(ingestSrc, /'mindwave_embed_event'/);
  assert.match(ingestSrc, /aggregateMindWaveEmbed/);

  // Maya-style pill collapse-to-logo-circle and expand arrow contracts
  assert.match(widgetSrc, /mindwave-launcher-minimize-btn/);
  assert.match(widgetSrc, /mindwave-launcher-expand-btn/);
  assert.match(widgetSrc, /mindwave-launcher-collapsed-circle/);
  assert.match(widgetSrc, /sentaient_mindwave_launcher_collapsed_v1/);

  assert.match(scriptSrc, /sentaient-mindwave-launcher-minimize-btn/);
  assert.match(scriptSrc, /sentaient-mindwave-launcher-expand-btn/);
  assert.match(scriptSrc, /sentaient-mindwave-launcher-circle/);
  assert.match(scriptSrc, /sentaient_mindwave_launcher_collapsed_v1/);

  // Launcher subtitle copy contract
  assert.match(widgetSrc, /Energy • Frequency • Vibration/);
  assert.doesNotMatch(widgetSrc, /Binaural • Soundscapes/);
  assert.match(scriptSrc, /Energy \\u2022 Frequency \\u2022 Vibration/);
  assert.doesNotMatch(scriptSrc, /Binaural \\u2022 Soundscapes/);
});

test('createMindWaveAnalyticsTracker tracks lifecycle, listen duration, debounce, beacon, gtag, and localStorage', () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const fetches = [];
  const beacons = [];
  const gtags = [];
  const features = [];
  const bridges = [];
  let fakeNow = 1000000;

  const tracker = createMindWaveAnalyticsTracker({
    embedSource: 'external_embed',
    hostOrigin: 'https://partner-site.example',
    hostPath: '/meditation',
    analyticsOrigin: 'https://sentaient.com',
    localStorage: mockStorage,
    sessionStorage: mockStorage,
    nowFn: () => fakeNow,
    fetchFn: (url, opts) => {
      fetches.push({ url, body: JSON.parse(opts.body) });
      return Promise.resolve({ ok: true });
    },
    sendBeaconFn: (url, data) => {
      beacons.push({ url, data });
      return true;
    },
    gtagFn: (...args) => gtags.push(args),
    onLocalFeature: (app, feat, meta) => features.push({ app, feat, meta }),
    onBridgeEmit: (type, payload) => bridges.push({ type, payload }),
    setTimeoutFn: (fn) => {
      fn();
      return 1;
    },
    clearTimeoutFn: () => {},
    initialSnapshot: {
      windowMode: 'compact',
      presetId: 'deep-focus',
      presetLabel: 'Deep Focus',
      visualId: 'matrix',
      audioMode: 'binaural',
      soundscapes: ['rain'],
    },
  });

  tracker.track('mindwave_embed_loaded');
  tracker.startPlaybackSession();
  tracker.track('mindwave_play_started', { trigger: 'preset' });
  tracker.trackDebounced('master_volume', 'mindwave_slider_adjusted', { control: 'master_volume', value: 0.6 });
  fakeNow += 45000; // 45 seconds of listening
  const flushed = tracker.stopPlaybackSession(null, { eventName: 'mindwave_play_paused', useBeacon: true });
  assert.equal(flushed, 45);

  const saved = JSON.parse(mockStorage.getItem(MINDWAVE_EMBED_EVENTS_STORAGE_KEY));
  assert.equal(saved.length, 4);
  assert.equal(fetches[0].url, 'https://sentaient.com/.netlify/functions/analytics-ingest');
  assert.equal(fetches[0].body.type, 'mindwave_embed_event');
  assert.equal(fetches[0].body.payload.hostDomain, 'partner-site.example');
  assert.equal(fetches[0].body.payload.embedSource, 'external_embed');
  assert.equal(beacons.length, 1);
  assert.equal(gtags.length, 4);
  assert.equal(features.length, 4);
  assert.equal(bridges.length, 4);
  assert.equal(resolveEmbedSourceLabel('sentaient_site'), 'sentAIent.com');
  assert.equal(resolveEmbedSourceLabel('external_embed'), 'External Site');

  tracker.dispose();
});

test('aggregateMindWaveEmbedEvents rolls up multi-host usage, rankings, and listen metrics', () => {
  const agg = aggregateMindWaveEmbedEvents([
    { eventName: 'mindwave_embed_impression', sessionId: 's1', hostDomain: 'sentaient.com', embedSource: 'sentaient_site', windowMode: 'minimized', timestamp: '2026-12-24T10:00:00Z' },
    { eventName: 'mindwave_mode_changed', sessionId: 's1', hostDomain: 'sentaient.com', embedSource: 'sentaient_site', windowMode: 'compact', toMode: 'compact', timestamp: '2026-12-24T10:00:10Z' },
    { eventName: 'mindwave_play_started', sessionId: 's1', hostDomain: 'sentaient.com', embedSource: 'sentaient_site', windowMode: 'compact', presetId: 'deep-focus', presetLabel: 'Deep Focus', visualId: 'matrix', audioMode: 'binaural', soundscapes: ['rain', 'bells'], timestamp: '2026-12-24T10:00:15Z' },
    { eventName: 'mindwave_play_paused', sessionId: 's1', hostDomain: 'sentaient.com', embedSource: 'sentaient_site', windowMode: 'minimized', listenSeconds: 120, timestamp: '2026-12-24T10:02:15Z' },
    { eventName: 'mindwave_embed_impression', sessionId: 's2', hostDomain: 'partner.org', embedSource: 'external_embed', windowMode: 'minimized', timestamp: '2026-12-24T11:00:00Z' },
    { eventName: 'mindwave_mode_changed', sessionId: 's2', hostDomain: 'partner.org', embedSource: 'external_embed', windowMode: 'fullscreen', toMode: 'fullscreen', timestamp: '2026-12-24T11:00:20Z' },
    { eventName: 'mindwave_preset_selected', sessionId: 's2', hostDomain: 'partner.org', embedSource: 'external_embed', windowMode: 'fullscreen', presetId: 'ocean-meditation', presetLabel: 'Ocean Drift', timestamp: '2026-12-24T11:00:25Z' },
    { eventName: 'mindwave_play_started', sessionId: 's2', hostDomain: 'partner.org', embedSource: 'external_embed', windowMode: 'fullscreen', presetId: 'ocean-meditation', presetLabel: 'Ocean Drift', visualId: 'ocean', audioMode: 'isochronic', soundscapes: ['ocean'], timestamp: '2026-12-24T11:00:26Z' },
    { eventName: 'mindwave_listen_heartbeat', sessionId: 's2', hostDomain: 'partner.org', embedSource: 'external_embed', windowMode: 'fullscreen', listenSeconds: 60, timestamp: '2026-12-24T11:01:26Z' },
    { eventName: 'mindwave_snippet_copied', sessionId: 's3', hostDomain: 'sentaient.com', embedSource: 'standalone_studio', windowMode: 'compact', timestamp: '2026-12-24T12:00:00Z' },
    { eventName: 'mindwave_studio_link_clicked', sessionId: 's2', hostDomain: 'partner.org', embedSource: 'external_embed', windowMode: 'fullscreen', timestamp: '2026-12-24T12:01:00Z' },
  ]);

  assert.equal(agg.totalEvents, 11);
  assert.equal(agg.totalImpressions, 2);
  assert.equal(agg.totalOpens, 2);
  assert.equal(agg.totalFullscreenOpens, 1);
  assert.equal(agg.totalPlays, 2);
  assert.equal(agg.totalListenSeconds, 180);
  assert.equal(agg.avgSessionListenSeconds, 90);
  assert.equal(agg.uniqueHosts, 2);
  assert.equal(agg.uniqueSessions, 3);
  assert.equal(agg.snippetCopies, 1);
  assert.equal(agg.studioClickthroughs, 1);
  assert.equal(agg.byHostDomain.length, 2);
  assert.equal(agg.byPreset[0].id, 'ocean-meditation');
  assert.equal(agg.byPreset[0].count, 2);
  assert.ok(agg.bySoundscape.some((s) => s.id === 'ocean'));
  assert.ok(agg.byAudioMode.some((m) => m.id === 'isochronic'));
  assert.equal(agg.byWindowMode.fullscreen, 5);
});

test('analytics-ingest handler accepts mindwave_embed_event POST cleanly', async () => {
  const { handler } = require('../netlify/functions/analytics-ingest.js');
  const res = await handler({
    httpMethod: 'POST',
    headers: { origin: 'https://external-example.com', 'x-forwarded-for': '203.0.113.42' },
    body: JSON.stringify({
      type: 'mindwave_embed_event',
      payload: {
        eventName: 'mindwave_play_started',
        embedSource: 'external_embed',
        hostOrigin: 'https://external-example.com',
        hostDomain: 'external-example.com',
        hostPath: '/focus',
        presetId: 'deep-focus',
        visualId: 'matrix',
        listenSeconds: 0,
      },
    }),
  });
  assert.equal(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.equal(body.success, true);
});
