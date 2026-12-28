import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as tsLauncher from '@/lib/maya-launcher-config';
import * as jsLauncher from '../../../src/services/mayaLauncherConfig.js';
import {
  DEFAULT_CONCIERGE_CONFIG,
  buildEmbedPreviewUrl,
  generateEmbedSnippet,
} from '@/lib/web-concierge';
import {
  SENTAIENT_APP_EMBED_PRESETS,
  generateSentaientAppSnippet,
  resolveFirstPartyAppConfig,
} from '../../../src/services/sentaientAppPresets.js';
import {
  encodeEmbedConfig,
  decodeEmbedConfig,
  generateClientEmbedSnippet,
  resolveWidgetConfig,
} from '../../../src/services/mayaWidgetConfig.js';
import serverPresets from '../../../netlify/functions/_maya-app-presets.js';
import appConfigHandler from '../../../netlify/functions/maya-app-config.js';
import backendSec from '../../../netlify/functions/_security.js';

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

describe('Ask Maya Minimize-to-Lotus & Advanced Placement Customization', () => {
  beforeEach(() => {
    storageMap.clear();
    (globalThis as Record<string, unknown>).window = {
      localStorage: memStorage,
      dispatchEvent: () => true,
      CustomEvent: class CustomEvent {
        type: string;
        detail: unknown;
        constructor(type: string, opts?: { detail?: unknown }) {
          this.type = type;
          this.detail = opts?.detail;
        }
      },
    };
    (globalThis as Record<string, unknown>).localStorage = memStorage;
    backendSec.resetRateLimiterForTests();
  });

  it('keeps 1:1 JS and TS parity for positions, defaults, and all 15 app presets', () => {
    expect(tsLauncher.LAUNCHER_POSITIONS).toEqual(jsLauncher.LAUNCHER_POSITIONS);
    expect(tsLauncher.LAUNCHER_POSITIONS).toHaveLength(8);
    expect(tsLauncher.DEFAULT_LAUNCHER_CONFIG).toEqual(jsLauncher.DEFAULT_LAUNCHER_CONFIG);
    expect(tsLauncher.SENTAIENT_APP_LAUNCHER_DEFAULTS).toEqual(jsLauncher.SENTAIENT_APP_LAUNCHER_DEFAULTS);

    for (const appId of Object.keys(tsLauncher.SENTAIENT_APP_LAUNCHER_DEFAULTS)) {
      const clientPreset = (SENTAIENT_APP_EMBED_PRESETS as Record<string, any>)[appId];
      const serverPreset = (serverPresets.SENTAIENT_APP_EMBED_PRESETS as Record<string, any>)[appId];
      expect(clientPreset?.launcher, `Client preset ${appId} missing launcher`).toEqual(serverPreset?.launcher);
      expect(clientPreset?.launcher, `Client preset ${appId} mismatch`).toEqual(
        tsLauncher.SENTAIENT_APP_LAUNCHER_DEFAULTS[appId]
      );
    }

    // Specialized defaults
    expect(tsLauncher.SENTAIENT_APP_LAUNCHER_DEFAULTS.sphinx.offsetY).toBe(62);
    expect(tsLauncher.SENTAIENT_APP_LAUNCHER_DEFAULTS.fantasy.mobileOffsetY).toBe(68);
    expect(tsLauncher.SENTAIENT_APP_LAUNCHER_DEFAULTS.interstellar.defaultState).toBe('minimized');
  });

  it('sanitizes offsets, z-index, anchor selectors, and route exclusions safely (JS + TS)', () => {
    const dirty = {
      position: 'invalid-pos' as any,
      offsetX: 999,
      offsetY: -50,
      mobilePosition: 'top-left' as const,
      zIndex: 999999999999,
      autoMinimizeSeconds: 2, // clamps up to 5 when > 0
      anchorSelector: 'div" onclick="alert(1)',
      hideOnRoutes: ['checkout', '/auth/*', '  ', '/checkout'],
      label: '  Concierge\u0000  ',
    };
    const tsNorm = tsLauncher.normalizeLauncherConfig(dirty);
    const jsNorm = jsLauncher.normalizeLauncherConfig(dirty);
    expect(tsNorm).toEqual(jsNorm);
    expect(tsNorm.position).toBe('bottom-right');
    expect(tsNorm.offsetX).toBe(320);
    expect(tsNorm.offsetY).toBe(0);
    expect(tsNorm.mobilePosition).toBe('top-left');
    expect(tsNorm.zIndex).toBe(2147483000);
    expect(tsNorm.autoMinimizeSeconds).toBe(5);
    expect(tsNorm.anchorSelector).toBe('');
    expect(tsNorm.hideOnRoutes).toEqual(['/checkout', '/auth/*']);
    expect(tsNorm.label).toBe('Concierge');

    // Valid safe selector passes
    expect(tsLauncher.sanitizeAnchorSelector('#maya-slot')).toBe('#maya-slot');
    expect(tsLauncher.sanitizeAnchorSelector('[data-maya-slot="x"]')).toBe('');
    expect(tsLauncher.sanitizeAnchorSelector('main > .maya-mount')).toBe('main > .maya-mount');
  });

  it('computes exact CSS coordinates for all 8 anchors, flush side-lotus docking, and mobile overrides', () => {
    for (const pos of tsLauncher.LAUNCHER_POSITIONS) {
      const expStyle = tsLauncher.computeLauncherPositionStyle(
        { position: pos.id, offsetX: 24, offsetY: 36 },
        { isMinimized: false, isMobile: false }
      );
      expect(expStyle.position).toBe('fixed');
      expect(expStyle).toEqual(
        jsLauncher.computeLauncherPositionStyle(
          { position: pos.id, offsetX: 24, offsetY: 36 },
          { isMinimized: false, isMobile: false }
        )
      );

      if (pos.horizontal === 'left') expect(expStyle.left).toBe('24px');
      if (pos.horizontal === 'right') expect(expStyle.right).toBe('24px');
      if (pos.horizontal === 'center') expect(expStyle.left).toBe('50%');

      if (pos.vertical === 'top') expect(String(expStyle.top)).toContain('36px');
      if (pos.vertical === 'bottom') expect(String(expStyle.bottom)).toContain('36px');
      if (pos.vertical === 'middle') expect(expStyle.top).toBe('50%');

      // Minimized docks flush against edge (0px)
      const minStyle = tsLauncher.computeLauncherPositionStyle(
        { position: pos.id, offsetX: 24, offsetY: 36, minimizedEdge: 'auto' },
        { isMinimized: true, isMobile: false }
      );
      expect(minStyle[pos.defaultDockEdge]).toBe('0px');
    }

    // Explicit dock edge override works even when anchor is left
    const forcedRight = tsLauncher.computeLauncherPositionStyle(
      { position: 'bottom-left', minimizedEdge: 'right', offsetY: 28 },
      { isMinimized: true }
    );
    expect(forcedRight.right).toBe('0px');
    expect(forcedRight.left).toBeUndefined();

    // Mobile override applies when isMobile = true
    const mobStyle = tsLauncher.computeLauncherPositionStyle(
      { position: 'bottom-right', mobilePosition: 'top-left', mobileOffsetX: 8, mobileOffsetY: 16 },
      { isMobile: true, isMinimized: false }
    );
    expect(mobStyle.left).toBe('8px');
    expect(String(mobStyle.top)).toContain('16px');
  });

  it('matches route exclusions and persists per-app minimized state & overrides', () => {
    expect(tsLauncher.shouldHideLauncherOnPath('/checkout', ['/checkout', '/auth/*'])).toBe(true);
    expect(tsLauncher.shouldHideLauncherOnPath('/checkout/step-2', ['/checkout'])).toBe(true);
    expect(tsLauncher.shouldHideLauncherOnPath('/auth/login', ['/auth/*'])).toBe(true);
    expect(tsLauncher.shouldHideLauncherOnPath('/pricing', ['/checkout', '/auth/*'])).toBe(false);

    expect(tsLauncher.loadLauncherMinimizedState('sphinx', 'expanded', true)).toBe(false);
    tsLauncher.saveLauncherMinimizedState('sphinx', true, true);
    expect(tsLauncher.loadLauncherMinimizedState('sphinx', 'expanded', true)).toBe(true);
    expect(tsLauncher.loadLauncherMinimizedState('sphinx', 'expanded', false)).toBe(false);

    tsLauncher.saveAppLauncherOverride('sphinx', { position: 'middle-left', defaultState: 'minimized' });
    const resolved = resolveFirstPartyAppConfig('sphinx');
    expect(resolved?.launcher?.position).toBe('middle-left');
    expect(resolved?.launcher?.defaultState).toBe('minimized');

    tsLauncher.resetAppLauncherOverride('sphinx');
    const reset = resolveFirstPartyAppConfig('sphinx');
    expect(reset?.launcher?.position).toBe('bottom-right');
    expect(reset?.launcher?.offsetY).toBe(62);
  });

  it('encodes custom placement & minimize options in both client & ecosystem embed snippets', () => {
    // Default ecosystem snippet stays backwards-compatible (no extra data-maya-* attributes)
    const defaultEco = generateSentaientAppSnippet('sphinx', 'https://sentaient.com');
    expect(defaultEco).toContain('data-maya-app="sphinx"');
    expect(defaultEco).not.toContain('data-maya-position=');

    // Custom ecosystem snippet emits clean data-maya-* attributes
    const customEco = generateSentaientAppSnippet('sphinx', 'https://sentaient.com', {
      position: 'middle-left',
      defaultState: 'minimized',
      minimizedEdge: 'left',
      offsetY: 80,
      draggable: true,
    });
    expect(customEco).toContain('data-maya-position="middle-left"');
    expect(customEco).toContain('data-maya-default-state="minimized"');
    expect(customEco).toContain('data-maya-minimized-edge="left"');
    expect(customEco).toContain('data-maya-offset-y="80"');
    expect(customEco).toContain('data-maya-draggable="true"');

    // External client snippet encodes launcher round-trip cleanly
    const resolvedClient = resolveWidgetConfig(
      {
        siteName: 'Acme Corp',
        position: 'top-right',
        launcher: {
          position: 'top-right',
          defaultState: 'minimized',
          offsetX: 32,
          offsetY: 40,
          size: 'sm',
          allowMinimize: true,
          minimizedEdge: 'right',
        },
      },
      { isExternalClient: true }
    );
    const decoded = decodeEmbedConfig(encodeEmbedConfig(resolvedClient));
    expect(decoded?.launcher?.position).toBe('top-right');
    expect(decoded?.launcher?.defaultState).toBe('minimized');
    expect(decoded?.launcher?.offsetX).toBe(32);
    expect(decoded?.launcher?.size).toBe('sm');

    const clientSnippet = generateClientEmbedSnippet(resolvedClient, 'https://sentaient.com');
    expect(clientSnippet).toContain('data-maya-config=');

    // web-concierge.ts snippet matches for both client and ecosystem modes
    const wcClient = generateEmbedSnippet(
      {
        ...DEFAULT_CONCIERGE_CONFIG,
        position: 'middle-right',
        launcher: { ...tsLauncher.DEFAULT_LAUNCHER_CONFIG, position: 'middle-right', defaultState: 'minimized' },
      },
      'https://sentaient.com'
    );
    expect(wcClient).toContain('data-maya-config=');
    const wcPreview = buildEmbedPreviewUrl(DEFAULT_CONCIERGE_CONFIG, 'https://sentaient.com');
    expect(wcPreview).toContain('/embed/maya?config=');

    const wcEco = generateEmbedSnippet(
      {
        ...DEFAULT_CONCIERGE_CONFIG,
        ecosystemAppId: 'liquid',
        position: 'top-left',
        launcher: { ...tsLauncher.DEFAULT_LAUNCHER_CONFIG, position: 'top-left', defaultState: 'minimized' },
      },
      'https://sentaient.com'
    );
    expect(wcEco).toContain('data-maya-app="liquid"');
    expect(wcEco).toContain('data-maya-position="top-left"');
    expect(wcEco).toContain('data-maya-default-state="minimized"');
  });

  it('serves merged launcher config in GET /api/maya-app-config and ships runtime script & lotus logo', async () => {
    const res = await appConfigHandler.handler({
      httpMethod: 'GET',
      queryStringParameters: { app: 'interstellar' },
      headers: { origin: 'https://sentaient.com' },
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.config.launcher.defaultState).toBe('minimized');

    // Script embed exposes full runtime API & attributes
    const scriptSrc = fs.readFileSync(path.resolve(process.cwd(), '../public/maya-concierge.js'), 'utf8');
    for (const token of [
      'data-maya-position',
      'data-maya-default-state',
      'data-maya-minimized-edge',
      'data-maya-hide-routes',
      'data-maya-anchor',
      'minimize: minimizeWidget',
      'expand: expandWidget',
      'setPlacement: setPlacement',
      'getPlacement: getPlacement',
      'maya_logo_final.png',
      'column-reverse',
      'sentaient-maya-minimize-btn',
      'sentaient-maya-expand-btn',
    ]) {
      expect(scriptSrc, `public/maya-concierge.js missing ${token}`).toContain(token);
    }

    // Lotus asset exists in both public/ and maya/public/
    expect(fs.existsSync(path.resolve(process.cwd(), '../public/maya_logo_final.png'))).toBe(true);
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/maya_logo_final.png'))).toBe(true);

    // VRM Sit FULL-shot framing fix is in place
    const vrmSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/vrm-maya.tsx'), 'utf8');
    expect(vrmSrc).toContain('fullDist * 1.1');
    expect(vrmSrc).toContain('faceY * 0.55');
  });
});
