import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  FIRST_PARTY_SENTAIENT_ORIGINS,
  SENTAIENT_APP_EMBED_PRESETS,
  detectAppIdFromPathname,
  generateSentaientAppSnippet,
  getSentaientAppEmbedPreset,
  isFirstPartySentaientOrigin,
  resolveFirstPartyAppConfig,
} from '../../../src/services/sentaientAppPresets.js';
import { resolveWidgetConfig } from '../../../src/services/mayaWidgetConfig.js';
import { isOriginAllowed } from '../../../src/utils/securityGuard.js';
import {
  applyMergedCloudState,
  collectLocalSyncState,
  verifyPassportPostMessage,
} from '../../../src/services/mayaCloudSync.js';
import serverPresets from '../../../netlify/functions/_maya-app-presets.js';
import appConfigHandler from '../../../netlify/functions/maya-app-config.js';
import cloudSyncHandler from '../../../netlify/functions/maya-cloud-sync.js';
import backendSec from '../../../netlify/functions/_security.js';

const ALL_14_APPS_AND_HUB = [
  'sentaient',
  'sphinx',
  'contango',
  'liquid',
  'legal',
  'autopilot',
  'pyramid',
  'matrix',
  'lightspeed',
  'fantasy',
  'mindwave',
  'elevate',
  'icebreaker',
  'interstellar',
  'maya',
];

const storageMap = new Map<string, string>();
const memStorage = {
  getItem: (k: string) => (storageMap.has(k) ? storageMap.get(k)! : null),
  setItem: (k: string, v: string) => {
    storageMap.set(k, String(v));
  },
  removeItem: (k: string) => {
    storageMap.delete(k);
  },
  clear: () => {
    storageMap.clear();
  },
  get length() {
    return storageMap.size;
  },
  key: (i: number) => Array.from(storageMap.keys())[i] ?? null,
};

describe('14-App Embedded Maya Platform, First-Party Trust Tier & Cloud Sync', () => {
  beforeEach(() => {
    storageMap.clear();
    (globalThis as Record<string, unknown>).window = { localStorage: memStorage };
    (globalThis as Record<string, unknown>).localStorage = memStorage;
    backendSec.resetRateLimiterForTests();
  });

  it('defines complete presets for all 14 apps + sentAIent hub in 1:1 parity between client & serverless modules', () => {
    for (const appId of ALL_14_APPS_AND_HUB) {
      const clientPreset = (SENTAIENT_APP_EMBED_PRESETS as Record<string, any>)[appId];
      const serverPreset = (serverPresets.SENTAIENT_APP_EMBED_PRESETS as Record<string, any>)[appId];
      expect(clientPreset, `Missing client preset for ${appId}`).toBeDefined();
      expect(serverPreset, `Missing server preset for ${appId}`).toBeDefined();
      expect(clientPreset.appId).toBe(serverPreset.appId);
      expect(clientPreset.siteName).toBe(serverPreset.siteName);
      expect(clientPreset.avatarUrl).toMatch(/^\/avatars\//);
      const cleanAssetPath = String(clientPreset.avatarUrl).split('#')[0].replace(/^\//, '');
      expect(
        fs.existsSync(path.resolve(process.cwd(), '../public', cleanAssetPath)),
        `Missing preset avatar asset public/${cleanAssetPath} for ${appId}`
      ).toBe(true);
      expect(clientPreset.brandPrimaryColor).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(clientPreset.quickPrompts.length).toBeGreaterThanOrEqual(3);
      expect(clientPreset.features.languageLearning).toBe(appId === 'maya');
    }

    expect(FIRST_PARTY_SENTAIENT_ORIGINS.length).toBeGreaterThanOrEqual(10);
    expect(getSentaientAppEmbedPreset('legaleagle')?.appId).toBe('legal');
    expect(getSentaientAppEmbedPreset('fantasyquant')?.appId).toBe('fantasy');
    expect(getSentaientAppEmbedPreset('cloveh2o')).toBeNull();
    expect(detectAppIdFromPathname('/matrix/agent-studio')).toBe('matrix');
    expect(detectAppIdFromPathname('/interstellar')).toBe('interstellar');
    expect(detectAppIdFromPathname('/liquid/banking')).toBe('liquid');
  });

  it('enforces first-party trust origin boundaries without weakening external client sandboxing', () => {
    expect(isFirstPartySentaientOrigin('https://sentaient.com')).toBe(true);
    expect(isFirstPartySentaientOrigin('https://liquid.sentaient.com')).toBe(true);
    expect(isFirstPartySentaientOrigin('https://fantasyquant.com')).toBe(true);
    expect(isFirstPartySentaientOrigin('https://sentaient-icebreaker-857.netlify.app')).toBe(true);
    expect(isFirstPartySentaientOrigin('http://127.0.0.1:4179')).toBe(true);

    expect(isFirstPartySentaientOrigin('https://evil.com')).toBe(false);
    expect(isFirstPartySentaientOrigin('https://sentaient.com.evil.com')).toBe(false);
    expect(isFirstPartySentaientOrigin('javascript:alert(1)')).toBe(false);
    expect(isFirstPartySentaientOrigin('null')).toBe(false);

    // Rejects first-party elevation when origin is untrusted external domain
    const blocked = resolveFirstPartyAppConfig('liquid', {}, { origin: 'https://thirdparty-client.com' });
    expect(blocked).toBeNull();

    // Approves first-party preset when origin is verified, while keeping passportTierSwitcher off in embeds
    const verified = resolveFirstPartyAppConfig('liquid', {}, { origin: 'https://sentaient.com' });
    expect(verified).toBeTruthy();
    expect(verified!.isExternalClient).toBe(false);
    expect(verified!.features.ecosystemOrchestrator).toBe(true);
    expect(verified!.features.adminIntegrations).toBe(true);
    expect(verified!.features.passportTierSwitcher).toBe(false);
    expect(isOriginAllowed('http://127.0.0.1:4179', verified!.allowedOrigins)).toBe(true);
    expect(isOriginAllowed('http://localhost:4179', verified!.allowedOrigins)).toBe(true);
    expect(isOriginAllowed('https://evil.com', verified!.allowedOrigins)).toBe(false);

    // GPU-friendly defaults enabled cleanly on heavy WebGL/Audio apps
    expect(resolveWidgetConfig(resolveFirstPartyAppConfig('interstellar', {}, { origin: 'https://sentaient.com' })!).gpuFriendlyDefault).toBe(true);
    expect(resolveWidgetConfig(resolveFirstPartyAppConfig('mindwave', {}, { origin: 'https://sentaient.com' })!).audioDucking).toBe(true);

    const snippet = generateSentaientAppSnippet('liquid', 'https://sentaient.com');
    expect(snippet).toContain('data-maya-app="liquid"');
  });

  it('provides bidirectional SDK and byte-for-byte identical embed scripts across public/ and maya/public/', () => {
    const rootLoader = fs.readFileSync(path.resolve(process.cwd(), '../public/maya-concierge.js'), 'utf8');
    const mayaLoader = fs.readFileSync(path.resolve(process.cwd(), 'public/maya-concierge.js'), 'utf8');
    expect(rootLoader).toBe(mayaLoader);

    for (const token of [
      'data-maya-app',
      'setContext',
      'registerActions',
      'nudge',
      'setPassportSession',
      '/api/maya-app-config?app=',
      'maya:speaking-start',
      'maya:stage-visible',
      'maya:invoke-action',
    ]) {
      expect(rootLoader).toContain(token);
    }
  });

  it('serves remote app configs on GET /api/maya-app-config and rejects unauthenticated POST overrides', async () => {
    const getRes = await appConfigHandler.handler({
      httpMethod: 'GET',
      headers: { origin: 'https://sentaient.com' },
      queryStringParameters: { app: 'liquid' },
    });
    expect(getRes.statusCode).toBe(200);
    const body = JSON.parse(getRes.body);
    expect(body.ok).toBe(true);
    expect(body.appId).toBe('liquid');
    expect(body.firstPartyVerified).toBe(true);
    expect(body.config.roleTitle).toContain('Chief Financial Officer');

    const postUnauth = await appConfigHandler.handler({
      httpMethod: 'POST',
      headers: { origin: 'https://sentaient.com' },
      body: JSON.stringify({ appId: 'liquid', disabled: true }),
    });
    expect(postUnauth.statusCode).toBe(401);
  });

  it('enforces authentication on cloud sync and merges local state cleanly', async () => {
    const unauthGet = await cloudSyncHandler.handler({
      httpMethod: 'GET',
      headers: { origin: 'https://sentaient.com' },
    });
    expect(unauthGet.statusCode).toBe(401);

    const unauthPost = await cloudSyncHandler.handler({
      httpMethod: 'POST',
      headers: { origin: 'https://sentaient.com' },
      body: JSON.stringify({ state: { memories: [{ id: 'm1', content: 'hi' }] } }),
    });
    expect(unauthPost.statusCode).toBe(401);

    memStorage.setItem('sentaient_maya_memories_v1', JSON.stringify([{ id: 'm1', content: 'local' }]));
    const merged = applyMergedCloudState({
      memories: [
        { id: 'm1', content: 'local' },
        { id: 'm2', content: 'from cloud' },
      ],
    }) as Record<string, unknown[]>;
    expect(merged.memories).toHaveLength(2);
    expect((collectLocalSyncState() as Record<string, unknown[]>).memories).toHaveLength(2);

    // Reject untrusted postMessage passport sync
    expect(
      verifyPassportPostMessage(
        {
          origin: 'https://evil.com',
          data: { type: 'maya:passport-sync', session: { email: 'admin@sentaient.com' } },
        },
        'https://evil.com'
      )
    ).toBeNull();
    expect(
      verifyPassportPostMessage(
        {
          origin: 'https://liquid.sentaient.com',
          data: { type: 'maya:passport-sync', session: { email: 'user@sentaient.com', name: 'Test' } },
        },
        'https://liquid.sentaient.com'
      )?.email
    ).toBe('user@sentaient.com');
  });

  it('applies tier-scaled distributed rate limiting with safe in-memory fallback', async () => {
    expect(backendSec.getTierRateMultiplier('Admin')).toBe(5);
    expect(backendSec.getTierRateMultiplier('Pro Stack')).toBe(2.5);
    expect(backendSec.getTierRateMultiplier('Explorer')).toBe(1);

    const res = await backendSec.checkDistributedRateLimit('test_bucket_1', {
      maxRequests: 2,
      windowMs: 60_000,
      tier: 'Explorer',
    });
    expect(res.allowed).toBe(true);
    expect(res.backend).toBe('memory');
    const res2 = await backendSec.checkDistributedRateLimit('test_bucket_1', { maxRequests: 2, windowMs: 60_000, tier: 'Explorer' });
    const res3 = await backendSec.checkDistributedRateLimit('test_bucket_1', { maxRequests: 2, windowMs: 60_000, tier: 'Explorer' });
    expect(res2.allowed).toBe(true);
    expect(res3.allowed).toBe(false);
  });

  it('mounts maya-concierge.js across standalone sibling HTML apps and official React Maya in MindWave', () => {
    const htmlExpectations: Array<[string, string]> = [
      ['../public/liquid/index.html', 'data-maya-app="liquid"'],
      ['../public/icebreaker/index.html', 'data-maya-app="icebreaker"'],
      ['../public/interstellar-game/index.html', 'data-maya-app="interstellar"'],
      ['../legaleagle/index.html', 'data-maya-app="legal"'],
      ['../lightspeed/index.html', 'data-maya-app="lightspeed"'],
      ['../matrix/index.html', 'data-maya-app="matrix"'],
      ['../pyramid/index.html', 'data-maya-app="pyramid"'],
      ['../dist/contango/index.html', 'data-maya-app="contango"'],
      ['../dist/legaleagle/index.html', 'data-maya-app="legal"'],
      ['../dist/lightspeed/index.html', 'data-maya-app="lightspeed"'],
      ['../lim_clone/frontend/index.html', 'data-maya-app="contango"'],
      ['../snowboarders-paradise/index.html', 'data-maya-app="elevate"'],
      ['../autopilot/app/layout.tsx', 'data-maya-app="autopilot"'],
      ['../finance_app/src/app/layout.tsx', 'data-maya-app="liquid"'],
      ['../fantasy-quant/src/app/layout.tsx', 'data-maya-app="fantasy"'],
      ['../icebreaker/admin-dashboard/index.html', 'data-maya-app="icebreaker"'],
    ];

    for (const [relPath, attr] of htmlExpectations) {
      const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      expect(content, `Missing Maya concierge script in ${relPath}`).toContain('/maya-concierge.js');
      expect(content, `Missing ${attr} in ${relPath}`).toContain(attr);
    }

    const headerFiles = [
      '../lightspeed/public/_headers',
      '../lightspeed/netlify.toml',
      '../pyramid/public/_headers',
      '../pyramid/dist/_headers',
      '../legaleagle/public/_headers',
      '../legaleagle/netlify.toml',
      '../fantasy-quant/public/_headers',
      '../fantasy-quant-mobile/public/_headers',
      '../finance_app/public/_headers',
      '../lim_clone/public/_headers',
      '../lim_clone/frontend/public/_headers',
      '../lim_clone/frontend/dist/_headers',
      '../icebreaker/mobile/public/_headers',
      '../icebreaker/b2b-portal/public/_headers',
      '../icebreaker/b2b-portal/netlify.toml',
    ];
    for (const relPath of headerFiles) {
      const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      expect(content, `${relPath} must not set X-Frame-Options DENY`).not.toMatch(/X-Frame-Options\s*[:=]\s*["']?DENY/i);
      expect(content, `${relPath} must allow sentaient.com script/frame`).toContain('https://sentaient.com');
    }

    const sphinxLayout = fs.readFileSync(path.resolve(process.cwd(), '../sphinx/sphinx-dashboard/src/app/layout.tsx'), 'utf8');
    expect(sphinxLayout).toContain('SphinxMayaConciergeLoader');
    const sphinxLoader = fs.readFileSync(path.resolve(process.cwd(), '../sphinx/sphinx-dashboard/src/components/SphinxMayaConciergeLoader.tsx'), 'utf8');
    expect(sphinxLoader).toContain('sphinxChatbotAnalytics');

    const mindwaveHtml = fs.readFileSync(path.resolve(process.cwd(), '../mindwave.html'), 'utf8');
    expect(mindwaveHtml).toContain('/src/mindwave/mountOfficialMaya.jsx');
    expect(mindwaveHtml).toContain('__mindwaveUseOfficialReactMaya');
    expect(mindwaveHtml).not.toContain('/maya-concierge.js');

    // Verify all Liquid sub-pages (except ~offline) include Ask Maya embed
    const liquidSubDir = path.resolve(process.cwd(), '../public/liquid');
    for (const entry of fs.readdirSync(liquidSubDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === '~offline') continue;
      const idx = path.join(liquidSubDir, entry.name, 'index.html');
      if (!fs.existsSync(idx)) continue;
      const content = fs.readFileSync(idx, 'utf8');
      expect(content, `Liquid sub-page ${entry.name} missing maya-concierge.js`).toContain('data-maya-app="liquid"');
    }

    // Verify React Ask Maya mounts pass analyticsContext
    for (const relPath of [
      '../src/Routes.jsx',
      '../src/pages/home/index.jsx',
      '../src/pages/demo3d/index.jsx',
      '../src/pages/MayaEmbedPage.jsx',
      '../src/components/ecosystem/SentaientMayaEmbed.jsx',
      '../src/mindwave/mountOfficialMaya.jsx',
    ]) {
      const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      expect(content, `${relPath} missing analyticsContext`).toContain('analyticsContext');
    }
  });
});
