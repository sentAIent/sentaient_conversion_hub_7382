import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as tsLauncher from '@/lib/maya-launcher-config';
import * as jsLauncher from '../../../src/services/mayaLauncherConfig.js';
import { resolveWidgetConfig } from '../../../src/services/mayaWidgetConfig.js';
import serverPresets from '../../../netlify/functions/_maya-app-presets.js';

const ROOT = resolve(__dirname, '../../..');
const read = (rel: string) => readFileSync(resolve(ROOT, rel), 'utf8');

describe('Cast in Autopilot opens in new window everywhere', () => {
  const sites = [
    'src/components/ecosystem/MayaWorldsPanel.jsx',
    'src/components/ecosystem/AskMayaConcierge.jsx',
    'maya/src/components/maya-worlds-modal.tsx',
    'maya/src/components/maya-core.tsx',
    'src/components/ecosystem/MayaConvoVideoStudio.jsx',
  ];

  it.each(sites)('%s uses window.open with noopener,noreferrer and never window.location.assign for /autopilot/studio', (rel) => {
    const src = read(rel);
    expect(src).not.toMatch(/window\.location\.assign\(\s*[`'"]\/autopilot\/studio/);
    expect(src).toMatch(/window\.open\([\s\S]{0,250}\/autopilot\/studio[\s\S]{0,250}_blank[\s\S]{0,80}noopener,noreferrer/);
  });

  it('sentaientAppSdkBridge prefers openNewTab for cast_world_avatar while keeping navigate for navigate_to_app', () => {
    const src = read('src/services/sentaientAppSdkBridge.js');
    const castIdx = src.indexOf("case 'cast_world_avatar':");
    const navIdx = src.indexOf("case 'navigate_to_app':");
    const toggleIdx = src.indexOf("case 'toggle_gpu_safe_mode':");
    const castBlock = src.slice(castIdx, navIdx);
    const navBlock = src.slice(navIdx, toggleIdx);
    expect(castBlock).toContain('handlers.openNewTab');
    expect(navBlock).not.toContain('handlers.openNewTab');
    expect(navBlock).toContain('handlers.navigate');
  });
});

describe('Autopilot Studio fast loading optimizations', () => {
  it('AuthContext exposes loading and renders children without blocking on !loading', () => {
    const src = read('src/contexts/AuthContext.jsx');
    expect(src).toMatch(/const value = \{[\s\S]*?\bloading\b/);
    expect(src).not.toContain('{!loading && children}');
    expect(src).toContain('{children}');
  });

  it('Routes.jsx lazy-loads GlobalMayaConciergeHost which excludes /autopilot/studio and wires openNewTab', () => {
    const routesSrc = read('src/Routes.jsx');
    expect(routesSrc).not.toContain("from './components/ecosystem/AskMayaConcierge'");
    expect(routesSrc).toMatch(/React\.lazy\(\(\) => import\('\.\/components\/ecosystem\/GlobalMayaConciergeHost'\)\)/);
    expect(routesSrc).toMatch(/<React\.Suspense fallback=\{null\}>\s*<GlobalMayaConciergeHost \/>\s*<\/React\.Suspense>/);

    const hostSrc = read('src/components/ecosystem/GlobalMayaConciergeHost.jsx');
    expect(hostSrc).toContain("'/autopilot/studio'");
    expect(hostSrc).toContain("openNewTab: (dest)");
    expect(hostSrc).toContain('noopener,noreferrer');
  });

  it('AutopilotAvatarStudioPage lazy-loads heavy modals and resolves handoff synchronously before useState', () => {
    const src = read('src/pages/AutopilotAvatarStudioPage.jsx');
    expect(src).toMatch(/lazy\(\(\) => import\('\.\.\/components\/ecosystem\/MayaClipStudioModal'\)\)/);
    expect(src).toMatch(/lazy\(\(\) => import\('\.\.\/components\/ecosystem\/MayaClipScriptLibraryDrawer'\)\)/);
    expect(src).toMatch(/lazy\(\(\) => import\('\.\.\/components\/ecosystem\/MayaWardrobeCustomizerPanel'\)\)/);
    expect(src).toMatch(/lazy\(\(\) => import\('\.\.\/components\/ecosystem\/MayaConvoVideoStudio'\)\)/);
    expect(src).toContain('initHandoffRef');
    const initIdx = src.indexOf('consumeAutopilotPendingWorldCast()');
    const avatarStateIdx = src.indexOf('const [avatarUrl, setAvatarUrl] = useState(initAvatarUrl)');
    expect(initIdx).toBeGreaterThan(-1);
    expect(avatarStateIdx).toBeGreaterThan(initIdx);
    expect(src).toMatch(/loading="lazy"\s+decoding="async"/);
  });

  it('MayaWorldsPanel and maya-worlds-modal lazy-load avatar thumbnails', () => {
    expect(read('src/components/ecosystem/MayaWorldsPanel.jsx')).toMatch(/loading="lazy"\s+decoding="async"/);
    expect(read('maya/src/components/maya-worlds-modal.tsx')).toMatch(/loading="lazy"\s+decoding="async"/);
  });
});

describe('Page tint stays disabled after toggling off', () => {
  it('userPreferences.js persists explicit tint overrides with timestamps and emits _changedKeys', () => {
    const src = read('src/services/userPreferences.js');
    expect(src).toContain("export const PAGE_TINT_EXPLICIT_STORAGE_KEY = 'sentaient_page_tint_explicit_v2'");
    expect(src).toContain('export function loadExplicitPageTintOverride()');
    expect(src).toContain('export function saveExplicitPageTintOverride(tint)');
    expect(src).toContain('userExplicit: true');
    expect(src).toContain('_changedKeys: Object.keys(patch || {})');
  });

  it('GlobalPageTint.jsx fixes all 5 tint revival bugs', () => {
    const src = read('src/components/ui/GlobalPageTint.jsx');
    // Bug A: _bgCycleOnly + tintRef.current
    expect(src).toContain('pageTint: tintRef.current');
    expect(src).toContain('_bgCycleOnly: true');
    expect(src).toContain('if (ev?.detail?._bgCycleOnly) return;');
    expect(src).toContain("!ev.detail._changedKeys.includes('pageTint')");
    // Bug B: timestamp-aware explicit override
    expect(src).toContain('loadExplicitPageTintOverride()');
    expect(src).toContain('explicitTs >= remoteTs');
    // Bug C: userToggledTintThisSessionRef guard
    expect(src).toContain('userToggledTintThisSessionRef');
    expect(src).toContain('if (!userToggledTintThisSessionRef.current)');
    // Bug D: storage event key filtering
    expect(src).toContain('const isTintKey =');
    expect(src).toContain('if (!isPrefsKey && !isTintKey) return;');
    // Bug E: applyTintPatch stamps explicit override and syncs __sentaientPrefs
    expect(src).toContain('saveExplicitPageTintOverride(next)');
    expect(src).toContain('window.__sentaientPrefs = { ...window.__sentaientPrefs, pageTint: next };');
  });
});

describe('Ask Maya button uses [brand name] Avatars subtitle', () => {
  it('defaults to sentAIent Avatars in JS and TS and matches all 15 app presets in serverless presets', () => {
    expect(tsLauncher.DEFAULT_LAUNCHER_CONFIG.subtitle).toBe('sentAIent Avatars');
    expect(jsLauncher.DEFAULT_LAUNCHER_CONFIG.subtitle).toBe('sentAIent Avatars');

    const expected: Record<string, string> = {
      sentaient: 'sentAIent Avatars',
      sphinx: 'Sphinx Avatars',
      contango: 'Contango Avatars',
      liquid: 'Liquid Avatars',
      legal: 'Legal Eagle Avatars',
      autopilot: 'Autopilot Avatars',
      pyramid: 'Pyramid Avatars',
      matrix: 'Matrix Avatars',
      lightspeed: 'LightSpeed Avatars',
      fantasy: 'FantasyQuant Avatars',
      mindwave: 'MindWave Avatars',
      elevate: 'Elevate Avatars',
      icebreaker: 'Icebreaker Avatars',
      interstellar: 'Interstellar Avatars',
      maya: 'sentAIent Avatars',
    };

    for (const [appId, sub] of Object.entries(expected)) {
      expect(tsLauncher.SENTAIENT_APP_LAUNCHER_DEFAULTS[appId].subtitle).toBe(sub);
      expect(jsLauncher.SENTAIENT_APP_LAUNCHER_DEFAULTS[appId].subtitle).toBe(sub);
      expect((serverPresets.SENTAIENT_APP_EMBED_PRESETS as Record<string, any>)[appId].launcher.subtitle).toBe(sub);
    }
  });

  it('auto-migrates legacy 4D / AI Voice subtitles to [brand name] Avatars while preserving brand Avatars labels', () => {
    for (const legacy of [
      'sentAIent 4D • Voice',
      'sentAIent 4D Voice',
      'sentAIent AI • Voice',
      'sentAIent AI Voice',
      'sentAIent • 4D Voice',
      '4D Voice',
      '4D • Voice',
      'AI • Voice',
      'sentAIent 4D',
    ]) {
      expect(tsLauncher.normalizeLauncherConfig({ subtitle: legacy }).subtitle).toBe('sentAIent Avatars');
      expect(jsLauncher.normalizeLauncherConfig({ subtitle: legacy }).subtitle).toBe('sentAIent Avatars');
      expect(
        jsLauncher.normalizeLauncherConfig({ subtitle: legacy }, jsLauncher.getAppLauncherDefaults('sphinx')).subtitle
      ).toBe('Sphinx Avatars');
    }
    expect(tsLauncher.normalizeLauncherConfig({ subtitle: 'Acme AI Avatars' }).subtitle).toBe('Acme AI Avatars');
    expect(jsLauncher.normalizeLauncherConfig({ subtitle: 'Acme AI Avatars' }).subtitle).toBe('Acme AI Avatars');
    expect(tsLauncher.normalizeLauncherConfig({ subtitle: 'sentAIent Avatars' }).subtitle).toBe('sentAIent Avatars');
    expect(jsLauncher.normalizeLauncherConfig({ subtitle: 'sentAIent Avatars' }).subtitle).toBe('sentAIent Avatars');
  });

  it('updates ToroidalSentaientCore Ask Maya pill label from AI Guide to sentAIent Avatars', () => {
    const coreSrc = read('src/pages/demo3d/components/ToroidalSentaientCore.jsx');
    expect(coreSrc).toContain('sentAIent Avatars');
    expect(coreSrc).not.toMatch(/>\s*AI Guide\s*</);
  });

  it('auto-purges legacy subtitles from persisted localStorage in site config & overrides loaders', () => {
    expect(read('src/services/mayaLauncherConfig.js')).toContain('window.localStorage.setItem(MAYA_APP_LAUNCHER_OVERRIDES_KEY');
    expect(read('maya/src/lib/maya-launcher-config.ts')).toContain('window.localStorage.setItem(MAYA_APP_LAUNCHER_OVERRIDES_KEY');
    expect(read('src/services/mayaWidgetConfig.js')).toContain('LEGACY_LAUNCHER_SUBTITLE_RE.test(rawSub)');
  });

  it('refreshes launcher config inside MayaLauncherButton useEffect for HMR safety', () => {
    const src = read('src/components/ecosystem/AskMayaConcierge.jsx');
    expect(src).toMatch(/useEffect\(\(\) => \{\s*if \(scopeKey === 'sentaient'\)/);
  });

  it('formats external client brand subtitles automatically', () => {
    expect(tsLauncher.formatBrandAvatarsSubtitle('Acme Corp')).toBe('Acme Corp Avatars');
    expect(jsLauncher.formatBrandAvatarsSubtitle('Maya • Acme Corp Avatars')).toBe('Acme Corp Avatars');
    expect(
      resolveWidgetConfig({ siteName: 'Acme Corp' }, { isExternalClient: true }).launcher.subtitle
    ).toBe('Acme Corp Avatars');
  });

  it('keeps public/maya-concierge.js and maya/public/maya-concierge.js byte-for-byte identical with Brand Avatars support', () => {
    const rootEmbed = read('public/maya-concierge.js');
    const mayaEmbed = read('maya/public/maya-concierge.js');
    expect(rootEmbed).toBe(mayaEmbed);
    expect(rootEmbed).toContain('sentAIent Avatars');
    expect(rootEmbed).toContain('formatBrandAvatarsSubtitle');
  });
});
