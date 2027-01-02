import fs from 'fs';
import http from 'http';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import ffmpegStatic from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import { REPO_ROOT } from './env.mjs';
import { findChromeExecutable } from './avatar-3d-renderer.mjs';

export const DEFAULT_DEMO_DURATION_SEC = 16.0;

export const FOCUS_8_BRANDS = [
  'icebreaker',
  'mindwave',
  'autopilot',
  'maya',
  'sphinx',
  'interstellar',
  'legaleagle',
  'sentaient',
];

const execFileAsync = promisify(execFile);

const REGISTRY_CONFIG_PATH = path.join(REPO_ROOT, 'autopilot', 'publisher', 'config', 'app-media-registry.json');
const REGISTRY_PUBLIC_PATH = path.join(REPO_ROOT, 'public', 'data', 'app-media-registry.json');
const APP_MEDIA_ROOT = path.join(REPO_ROOT, 'public', 'app-media');

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.vrm': 'application/octet-stream',
  '.glb': 'application/octet-stream',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
};

export const CONNECTED_APP_CATALOG = [
  {
    brandId: 'sentaient',
    name: 'SentAIent',
    worldKey: 'sentaient',
    stationIndex: 0,
    appUrl: '/landing',
    demoAction: { kind: 'scroll', stepY: 560 },
    worldTags: ['world_3d', 'hub', 'ecosystem', 'portal', 'sentaient'],
    demoTags: ['app_demo_ui', 'landing', 'ecosystem', 'overview', 'live'],
  },
  {
    brandId: 'sphinx',
    name: 'Sphinx',
    worldKey: 'sphinx',
    stationIndex: 9,
    appUrl: '/sphinx/',
    demoAction: { kind: 'scroll_or_click', selector: 'button, [role="tab"]', stepY: 420 },
    worldTags: ['world_3d', 'geospatial', 'radar', 'real-estate'],
    demoTags: ['app_demo_ui', 'map', 'parcel', 'intel', 'dashboard'],
  },
  {
    brandId: 'contangoquant',
    name: 'Contango Quant',
    worldKey: 'contango',
    stationIndex: 7,
    appUrl: '/contango/',
    demoMode: 'direct_with_sandbox_fallback',
    sandboxKey: 'contango',
    demoAction: { kind: 'scroll_or_click', selector: 'button, [role="tab"]', stepY: 460 },
    worldTags: ['world_3d', 'trading', 'quant', 'markets'],
    demoTags: ['app_demo_ui', 'desk', 'charts', 'signals', 'dashboard'],
  },
  {
    brandId: 'liquid',
    name: 'Liquid',
    worldKey: 'liquid',
    stationIndex: 10,
    appUrl: '/liquid/',
    preferLocalDist: true,
    demoMode: 'direct_with_sandbox_fallback',
    sandboxKey: 'liquid',
    demoAction: { kind: 'scroll_or_click', selector: 'button, [role="tab"]', stepY: 460 },
    worldTags: ['world_3d', 'finance', 'treasury', 'accounting'],
    demoTags: ['app_demo_ui', 'ledger', 'gaap', 'tax', 'dashboard'],
  },
  {
    brandId: 'pyramid',
    name: 'PyRAmid',
    worldKey: 'pyramid',
    stationIndex: 12,
    appUrl: '/pyramid',
    demoAction: { kind: 'scroll', stepY: 540 },
    worldTags: ['world_3d', 'profit', 'venture', 'architecture'],
    demoTags: ['app_demo_ui', 'portal', 'pricing', 'workflow', 'live'],
  },
  {
    brandId: 'autopilot',
    name: 'AutoPilot',
    worldKey: 'autopilot',
    stationIndex: 5,
    appUrl: '/autopilot/studio',
    secondaryAppUrl: '/autopilot/planner',
    demoAction: { kind: 'secondary_route' },
    worldTags: ['world_3d', 'growth', 'marketing', 'command'],
    demoTags: ['app_demo_ui', 'studio', 'avatar', 'planner', 'calendar'],
  },
  {
    brandId: 'maya',
    name: 'Maya',
    worldKey: 'maya',
    stationIndex: 11,
    appUrl: '/maya/index.html',
    demoAction: { kind: 'scroll', stepY: 420 },
    worldTags: ['world_3d', 'avatar', 'voice', 'concierge'],
    demoTags: ['app_demo_ui', 'avatar', 'companion', 'chat', 'live'],
  },
  {
    brandId: 'matrix',
    name: 'Matrix',
    worldKey: 'matrix',
    stationIndex: 13,
    appUrl: '/matrix-chat',
    demoMode: 'direct_with_sandbox_fallback',
    sandboxKey: 'matrix',
    demoAction: { kind: 'scroll_or_click', selector: 'button, [role="tab"]', stepY: 460 },
    worldTags: ['world_3d', 'code', 'agents', 'engineering'],
    demoTags: ['app_demo_ui', 'studio', 'code', 'agents', 'ide'],
  },
  {
    brandId: 'lightspeed',
    name: 'LightSpeed',
    worldKey: 'lightspeed',
    stationIndex: 14,
    appUrl: '/lightspeed/',
    demoMode: 'ecosystem_sandbox',
    sandboxKey: 'lightspeed',
    demoAction: { kind: 'scroll', stepY: 420 },
    worldTags: ['world_3d', 'edge', 'security', 'cto'],
    demoTags: ['app_demo_ui', 'defense', 'edge', 'dashboard', 'live'],
  },
  {
    brandId: 'legaleagle',
    name: 'Legal Eagle',
    worldKey: 'legal',
    stationIndex: 4,
    appUrl: '/legaleagle/',
    demoAction: { kind: 'scroll', stepY: 480 },
    worldTags: ['world_3d', 'legal', 'contracts', 'law'],
    demoTags: ['app_demo_ui', 'audit', 'contracts', 'clauses', 'live'],
  },
  {
    brandId: 'mindwave',
    name: 'MindWave',
    worldKey: 'mindwave',
    stationIndex: 1,
    appUrl: '/mindwave',
    demoAction: { kind: 'scroll_or_click', selector: 'button[data-mode], button', stepY: 360 },
    worldTags: ['world_3d', 'wellness', 'audio', 'cymatics'],
    demoTags: ['app_demo_ui', 'binaural', 'focus', 'sleep', 'player'],
  },
  {
    brandId: 'elevate',
    name: 'Elevate',
    worldKey: 'elevate',
    stationIndex: 8,
    appUrl: '/?world=elevate',
    isWorldApp: true,
    demoAction: { kind: 'world_pan' },
    worldTags: ['world_3d', 'snowboarding', 'alpine', 'survival', 'game'],
    demoTags: ['app_demo_ui', 'gameplay', 'snowboarding', '3d', 'live'],
  },
  {
    brandId: 'icebreaker',
    name: 'Icebreaker',
    worldKey: 'icebreaker',
    stationIndex: 2,
    appUrl: '/icebreaker/',
    demoMode: 'ecosystem_sandbox',
    sandboxKey: 'icebreaker',
    companionUiAssets: [
      'public/icebreaker_feed_mockup.jpg',
      'public/icebreaker_map_mockup.jpg',
    ],
    demoAction: { kind: 'scroll', stepY: 420 },
    worldTags: ['world_3d', 'social', 'irl', 'discovery'],
    demoTags: ['app_demo_ui', 'feed', 'map', 'venue', 'mobile'],
  },
  {
    brandId: 'interstellar',
    name: 'Interstellar',
    worldKey: 'interstellar',
    stationIndex: 3,
    appUrl: '/interstellar-game/',
    demoAction: { kind: 'scroll_or_click', selector: 'button', stepY: 360 },
    worldTags: ['world_3d', 'space', 'orbit', 'game'],
    demoTags: ['app_demo_ui', 'gameplay', 'fleet', 'webgl', 'live'],
  },
  {
    brandId: 'fantasyquant',
    name: 'Fantasy Quant',
    worldKey: 'fantasy',
    stationIndex: 6,
    appUrl: '/fantasyquant',
    demoAction: { kind: 'scroll_or_click', selector: 'button, [role="tab"]', stepY: 460 },
    worldTags: ['world_3d', 'sports', 'quant', 'odds'],
    demoTags: ['app_demo_ui', 'analytics', 'scoreboard', 'kelly', 'live'],
  },
];

const CLEAN_WORLD_CSS = `
  header,
  nav,
  [data-testid="global-page-tint-overlay"],
  [data-testid="global-page-tint-toggle"],
  [aria-label*="Page Color Tint" i],
  [aria-label*="Return to Home Hub" i],
  [aria-label*="Exit Auto Tour" i],
  [aria-label*="Ask Maya" i],
  button[title*="Explore all 14+" i],
  button[title*="Universal Passport" i],
  button[title*="Ask Maya" i],
  .fixed.top-2\\.5.left-2\\.5,
  .fixed.top-4.left-4,
  .fixed.bottom-\\[58px\\],
  .fixed.bottom-5.left-5,
  .fixed.bottom-5.right-5,
  .fixed.bottom-4.right-4 {
    opacity: 0 !important;
    pointer-events: none !important;
    visibility: hidden !important;
  }
  html, body {
    overflow: hidden !important;
    background: #02040a !important;
  }
`;

const CLEAN_DEMO_CSS = `
  [data-testid="global-page-tint-overlay"],
  [data-testid="global-page-tint-toggle"],
  [aria-label*="Page Color Tint" i],
  button[title*="Ask Maya" i],
  .fixed.bottom-\\[58px\\].left-2\\.5,
  .fixed.bottom-5.left-5 {
    opacity: 0 !important;
    pointer-events: none !important;
    visibility: hidden !important;
  }
`;

function parseCliArgs(argv = process.argv.slice(2)) {
  const out = {
    all: false,
    focus8: false,
    brands: [],
    baseUrl: 'https://sentaient.com',
    worldsOnly: false,
    demosOnly: false,
    force: false,
    useLocalDist: false,
    liveVideo: false,
    durationSec: DEFAULT_DEMO_DURATION_SEC,
  };
  for (const arg of argv) {
    if (arg === '--all') out.all = true;
    else if (arg === '--focus8') {
      out.focus8 = true;
      out.liveVideo = true;
      out.brands.push(...FOCUS_8_BRANDS);
    } else if (arg === '--live-video') out.liveVideo = true;
    else if (arg === '--no-live-video') out.liveVideo = false;
    else if (arg === '--worlds-only') out.worldsOnly = true;
    else if (arg === '--demos-only') out.demosOnly = true;
    else if (arg === '--force') out.force = true;
    else if (arg === '--local-dist') out.useLocalDist = true;
    else if (arg.startsWith('--duration=')) {
      const parsed = Number(arg.slice('--duration='.length).trim());
      if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 45) out.durationSec = Math.round(parsed * 10) / 10;
    } else if (arg.startsWith('--brand=')) {
      const val = arg.slice('--brand='.length).trim().toLowerCase();
      if (val) out.brands.push(...val.split(',').map((s) => s.trim()).filter(Boolean));
    } else if (arg.startsWith('--base-url=')) {
      const val = arg.slice('--base-url='.length).trim().replace(/\/+$/, '');
      if (val) out.baseUrl = val;
    }
  }
  out.brands = Array.from(new Set(out.brands));
  if (!out.all && out.brands.length === 0) out.all = true;
  return out;
}

function resolveBrowserExecutable() {
  const home = process.env.HOME || '';
  const candidates = [
    process.env.PLAYWRIGHT_CHROME_PATH,
    findChromeExecutable(),
    path.join(home, 'Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-x64/chrome-headless-shell'),
  ].filter((p) => p && fs.existsSync(p));
  return candidates[0] || null;
}

async function launchHarvesterBrowser() {
  const { chromium } = await import('playwright-core');
  const execPath = resolveBrowserExecutable();
  const isMac = process.platform === 'darwin';
  const launchOpts = {
    headless: true,
    ...(isMac
      ? {
          ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
          args: [
            '--no-sandbox',
            '--disable-dev-shm-usage',
            '--mute-audio',
            '--use-gl=angle',
            '--use-angle=metal',
            '--enable-webgl',
            '--ignore-gpu-blocklist',
          ],
        }
      : {
          args: ['--no-sandbox', '--disable-dev-shm-usage', '--mute-audio'],
        }),
    timeout: 60000,
  };
  if (execPath) launchOpts.executablePath = execPath;
  return chromium.launch(launchOpts);
}

async function startLocalDistServer() {
  const distDir = path.join(REPO_ROOT, 'dist');
  const liquidCssFallback = path.join(distDir, 'liquid', '_next', 'static', 'chunks', '3zcgeb4we6-ou.css');
  const server = http.createServer((req, res) => {
    const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
    let target = path.join(distDir, reqPath);
    if (!fs.existsSync(target) && reqPath.startsWith('/_next/')) {
      const cand1 = path.join(distDir, 'liquid', reqPath);
      const cand2 = path.join(REPO_ROOT, 'public', 'liquid', reqPath);
      if (fs.existsSync(cand1)) target = cand1;
      else if (fs.existsSync(cand2)) target = cand2;
      else if (reqPath.endsWith('.css') && fs.existsSync(liquidCssFallback)) target = liquidCssFallback;
    }
    if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
      const idx = path.join(target, 'index.html');
      if (fs.existsSync(idx)) target = idx;
    }
    if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      target = path.join(distDir, 'index.html');
    }
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
    fs.createReadStream(target).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

async function measureEntropy(buf) {
  const stats = await sharp(buf).stats();
  const channels = stats.channels || [];
  if (channels.length === 0) return 0;
  const avgStdev = channels.slice(0, 3).reduce((acc, c) => acc + (c.stdev || 0), 0) / Math.min(3, channels.length);
  return Math.round(avgStdev * 100) / 100;
}

async function saveResizedJpeg(rawBuf, outPath, width = 1200, height = 1500, quality = 88) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await sharp(rawBuf)
    .resize(width, height, { fit: 'cover', position: 'center' })
    .jpeg({ quality, mozjpeg: true })
    .toFile(outPath);
  const stat = fs.statSync(outPath);
  const entropy = await measureEntropy(outPath);
  return { bytes: stat.size, entropy, width, height };
}

async function hideWorldOverlays(page) {
  await page.addStyleTag({ content: CLEAN_WORLD_CSS }).catch(() => {});
  await page
    .evaluate(() => {
      document.querySelectorAll('[data-tint-exempt="world-card-logo"]').forEach((img) => {
        let node = img;
        while (node && node.parentElement && node.parentElement !== document.body) {
          const st = getComputedStyle(node);
          if (st.position === 'fixed' || st.position === 'absolute') {
            node.style.display = 'none';
            break;
          }
          node = node.parentElement;
        }
      });
      // Hide any residual fixed HUD cards / buttons while preserving the WebGL canvas
      document.querySelectorAll('a, button').forEach((el) => {
        const txt = (el.textContent || '').trim();
        if (/ENTER APP|TRY LIVE SANDBOX|RETURN TO HUB|EXIT TOUR|Explore Apps|Passport|Ask Maya/i.test(txt)) {
          let node = el;
          while (node && node.parentElement && node.parentElement !== document.body) {
            const st = getComputedStyle(node);
            if (st.position === 'fixed' || st.position === 'absolute') {
              node.style.display = 'none';
              break;
            }
            node = node.parentElement;
          }
        }
      });
    })
    .catch(() => {});
}

async function scrollAppContent(page, stepY = 420) {
  await page
    .evaluate((dy) => {
      window.scrollBy({ top: dy, behavior: 'instant' });
      const candidates = Array.from(document.querySelectorAll('main, [role="dialog"], section, div'))
        .filter((el) => {
          const st = getComputedStyle(el);
          return (
            (st.overflowY === 'auto' || st.overflowY === 'scroll') &&
            el.scrollHeight > el.clientHeight + 80 &&
            el.clientWidth > 260 &&
            el.clientHeight > 260
          );
        })
        .sort((a, b) => (b.scrollHeight - b.clientHeight) - (a.scrollHeight - a.clientHeight));
      if (candidates[0]) {
        candidates[0].scrollTop += dy;
      }
    }, stepY)
    .catch(() => {});
}

async function handleAppModalsAndGates(page, app) {
  const id = app.brandId;
  try {
    if (id === 'legaleagle') {
      await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          /I Understand|Agree|Accept/i.test(b.textContent || '')
        );
        if (btn) btn.click();
      });
      await page.waitForTimeout(1800);
    } else if (id === 'mindwave') {
      // 1. Check all welcome checkboxes & click ACCEPT & CONTINUE
      const cbs = page.locator('input[type="checkbox"]');
      const cbCount = await cbs.count();
      for (let i = 0; i < cbCount; i += 1) {
        await cbs.nth(i).check({ force: true }).catch(() => cbs.nth(i).click({ force: true }).catch(() => {}));
      }
      await page.waitForTimeout(350);
      const acceptBtn = page.getByRole('button', { name: /ACCEPT\s*&\s*CONTINUE/i }).first();
      await acceptBtn.scrollIntoViewIfNeeded().catch(() => {});
      await acceptBtn.click({ force: true }).catch(() => {});
      await page.waitForTimeout(1800);

      // 2. Dismiss "AI Neuro Coach Consent" modal if shown (may appear asynchronously after welcome)
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const consentClicked = await page.evaluate(() => {
          const btn = Array.from(document.querySelectorAll('button')).find((b) =>
            /I Consent\s*&\s*Continue|Decline\s*\(Local Only\)/i.test((b.textContent || '').trim())
          );
          if (btn) {
            btn.click();
            return true;
          }
          return false;
        }).catch(() => false);
        if (consentClicked) {
          await page.waitForTimeout(1000);
          const stillThere = await page.evaluate(() => /AI Neuro Coach Consent/i.test(document.body?.innerText || '')).catch(() => false);
          if (!stillThere) break;
        }
        await page.waitForTimeout(600);
      }

      // 3. Close "MindWave Guide" right-hand drawer & any lingering welcome/share modal
      for (let attempt = 0; attempt < 3; attempt += 1) {
        await page.evaluate(() => {
          const heading = Array.from(document.querySelectorAll('h1,h2,h3,div,span')).find((el) =>
            /^MindWave Guide\b/i.test((el.textContent || '').trim())
          );
          if (heading) {
            const container = heading.parentElement?.parentElement || heading.parentElement;
            const xBtn = container?.querySelector('button');
            if (xBtn) xBtn.click();
          }
          document.querySelectorAll('button').forEach((b) => {
            const txt = (b.textContent || '').trim();
            if (/^(Close|Skip|Dismiss|Got it|Mark as Read|I Consent & Continue|Decline \(Local Only\))$/i.test(txt)) b.click();
          });
        }).catch(() => {});
        await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(700);
      }
    } else if (id === 'sphinx') {
      await page.evaluate(() => {
        document.querySelectorAll('button').forEach((b) => {
          const clean = (b.textContent || '').trim().toLowerCase().replace(/^[✓✔✕×•\s]+/, '');
          const title = (b.title || '').trim().toLowerCase();
          if (clean === 'skip for now' || clean === 'got it' || clean === 'dismiss' || title === 'close setup guide') {
            try { b.click(); } catch {}
          }
        });
      }).catch(() => {});
      await page.waitForTimeout(700);
      await page.evaluate(() => {
        document.querySelectorAll('button').forEach((b) => {
          const clean = (b.textContent || '').trim().toLowerCase().replace(/^[✓✔✕×•\s]+/, '');
          if (clean === 'accept all' || clean === 'essential only' || clean === 'accept') {
            try { b.click(); } catch {}
          }
        });
      }).catch(() => {});
      await page.waitForTimeout(1200);
    } else if (id === 'interstellar') {
      await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          /I AM 13 YEARS OR OLDER|Play|Launch/i.test(b.textContent || '')
        );
        if (btn) btn.click();
      });
      await page.waitForTimeout(2600);
    } else if (id === 'maya') {
      for (let step = 0; step < 5; step += 1) {
        const clicked = await page.evaluate(() => {
          const btn = Array.from(document.querySelectorAll('button')).find((b) => {
            const clean = (b.textContent || '').trim().replace(/^[✓✔✕×•\s]+/, '');
            return /^(Skip|Get Started|Enter|Done|Accept All|Accept & Continue|I Consent & Continue|Got it)$/i.test(clean);
          });
          if (btn) {
            btn.click();
            return true;
          }
          return false;
        });
        if (!clicked) break;
        await page.waitForTimeout(600);
      }
      // Explicitly clear bottom Privacy & Consent bar if still present
      await page.evaluate(() => {
        document.querySelectorAll('button').forEach((b) => {
          const clean = (b.textContent || '').trim().toLowerCase().replace(/^[✓✔✕×•\s]+/, '');
          if (
            clean === 'accept all' ||
            clean === 'accept' ||
            clean === 'got it' ||
            clean.includes('accept & continue') ||
            clean.includes('consent & continue')
          ) {
            try { b.click(); } catch {}
          }
        });
      }).catch(() => {});
      // Wait up to 22s for 3D VRM companion avatar canvas to mount & finish loading past spinner
      for (let i = 0; i < 44; i += 1) {
        const ready = await page.evaluate(() => ({
          spinner: /Loading companion avatar/i.test(document.body?.innerText || ''),
          hasCanvas: document.querySelectorAll('canvas').length > 0,
        })).catch(() => ({ spinner: true, hasCanvas: false }));
        if (!ready.spinner && ready.hasCanvas) break;
        await page.waitForTimeout(500);
      }
      await page.waitForTimeout(1500);
    } else if (id === 'contangoquant') {
      await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          /Reviewer Demo|Demo Access/i.test(b.textContent || '')
        );
        if (btn) btn.click();
      });
      await page.waitForTimeout(3800);
    } else if (id === 'fantasyquant') {
      for (let i = 0; i < 20; i += 1) {
        const loading = await page.evaluate(() =>
          /LOADING LIVE QUANT DATA/i.test(document.body?.innerText || '')
        ).catch(() => false);
        if (!loading) break;
        await page.waitForTimeout(550);
      }
      await page.waitForTimeout(1000);
    }
  } catch {
    // Non-fatal modal interaction failure
  }
  await dismissTransientModals(page);
}

async function openEcosystemSandboxView(page, baseUrl, sandboxKey) {
  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.addStyleTag({ content: CLEAN_DEMO_CSS }).catch(() => {});
  let mounted = false;
  for (let i = 0; i < 30; i += 1) {
    mounted = await page.evaluate(() => typeof window._openEcosystemSandbox === 'function').catch(() => false);
    if (mounted) break;
    await page.waitForTimeout(450);
  }
  if (!mounted) {
    throw new Error(`_openEcosystemSandbox not mounted for ${sandboxKey}`);
  }
  await page.evaluate((key) => {
    window._openEcosystemSandbox(key);
  }, sandboxKey);
  await page.waitForTimeout(2200);
  await hideWorldOverlays(page);
  await page.waitForTimeout(500);
}

export function computeLiveVideoTrimStartSec(setupElapsedMs = 0) {
  const safeMs = Number.isFinite(Number(setupElapsedMs)) ? Math.max(0, Number(setupElapsedMs)) : 0;
  return Math.round(Math.max(0.9, safeMs / 1000 + 0.35) * 100) / 100;
}

export function shouldDismissModalButton(text = '', aria = '') {
  const rawText = String(text || '').trim().toLowerCase();
  const rawAria = String(aria || '').trim().toLowerCase();
  if (/close sandbox|close drawer|studio|menu|tab|mode/i.test(`${rawText} ${rawAria}`)) {
    return false;
  }
  const clean = rawText.replace(/^[✓✔✕×•\s]+/, '').trim();
  return (
    clean === 'skip for now' ||
    clean === 'accept' ||
    clean === 'accept all' ||
    clean === 'essential only' ||
    clean === 'got it' ||
    clean === 'dismiss' ||
    clean.includes('accept & continue') ||
    clean.includes('consent & continue')
  );
}

async function dismissTransientModals(page) {
  await page
    .evaluate(() => {
      const selectors = [
        'button[aria-label*="close" i]',
        'button[aria-label*="dismiss" i]',
        '[data-dismiss="modal"]',
        'button',
      ];
      for (const sel of selectors) {
        document.querySelectorAll(sel).forEach((el) => {
          const text = (el.textContent || '').trim().toLowerCase();
          const aria = (el.getAttribute('aria-label') || '').toLowerCase();
          // Never close the sandbox drawer we intentionally opened!
          if (/close sandbox|close drawer|studio|menu|tab|mode/i.test(`${text} ${aria}`)) return;
          const clean = text.replace(/^[✓✔✕×•\s]+/, '').trim();
          if (
            clean === 'skip for now' ||
            clean === 'accept' ||
            clean === 'accept all' ||
            clean === 'essential only' ||
            clean === 'got it' ||
            clean === 'dismiss' ||
            clean.includes('accept & continue') ||
            clean.includes('consent & continue')
          ) {
            try { el.click(); } catch {}
          }
        });
      }
    })
    .catch(() => {});
}

export async function encodeDemoVideoFromFrames({
  framePaths = [],
  outPath,
  width = 1080,
  height = 1920,
  fps = 24,
  totalSec = DEFAULT_DEMO_DURATION_SEC,
}) {
  const valid = framePaths.filter((p) => p && fs.existsSync(p));
  if (valid.length === 0) {
    throw new Error('No valid frames provided for demo video encoding.');
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const fade = 0.25;
  const n = valid.length;
  const perSeg = Math.max(0.85, Math.round(((totalSec + fade * (n - 1)) / n) * 100) / 100);
  const framesPerSeg = Math.max(fps, Math.round(perSeg * fps));

  const inputs = [];
  const filters = [];
  for (let i = 0; i < n; i += 1) {
    inputs.push('-loop', '1', '-t', String(perSeg), '-i', valid[i]);
    const dirZoom = i % 2 === 0
      ? `zoompan=z='min(zoom+0.0008,1.05)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`
      : `zoompan=z='if(lte(zoom,1.0),1.04,max(1.001,zoom-0.0006))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
    filters.push(
      `[${i}:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},scale=${Math.round(width * 1.06)}:${Math.round(height * 1.06)},${dirZoom}:d=${framesPerSeg}:s=${width}x${height}:fps=${fps},setpts=PTS-STARTPTS[v${i}]`
    );
  }

  let lastLabel = 'v0';
  for (let i = 1; i < n; i += 1) {
    const outLabel = i === n - 1 ? 'vout' : `x${i}`;
    const offset = Math.max(0.2, Math.round((perSeg * i - fade * i) * 100) / 100);
    filters.push(`[${lastLabel}][v${i}]xfade=transition=${i === 1 ? 'smoothleft' : 'fade'}:duration=${fade}:offset=${offset}${i === n - 1 ? ',format=yuv420p' : ''}[${outLabel}]`);
    lastLabel = outLabel;
  }
  if (n === 1) {
    filters.push(`[v0]format=yuv420p[vout]`);
  }

  const audioIdx = n;
  inputs.push('-f', 'lavfi', '-t', String(totalSec), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100');

  await execFileAsync(
    ffmpegStatic,
    [
      '-y',
      ...inputs,
      '-filter_complex', filters.join(';'),
      '-map', '[vout]',
      '-map', `${audioIdx}:a:0`,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '26',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '64k',
      '-movflags', '+faststart',
      '-shortest',
      outPath,
    ],
    { timeout: 120000 }
  );

  const stat = fs.statSync(outPath);
  return { outPath, bytes: stat.size, durationSec: totalSec, width, height };
}

export async function captureAllAppWorlds({
  browser,
  baseUrl,
  targets = CONNECTED_APP_CATALOG,
  force = false,
} = {}) {
  const results = {};
  const needed = targets.filter((app) => {
    const outPath = path.join(APP_MEDIA_ROOT, app.brandId, 'world.jpg');
    return force || !fs.existsSync(outPath) || fs.statSync(outPath).size < 15000;
  });

  if (needed.length === 0) {
    for (const app of targets) {
      const p = path.join(APP_MEDIA_ROOT, app.brandId, 'world.jpg');
      if (fs.existsSync(p)) {
        results[app.brandId] = { ok: true, path: `public/app-media/${app.brandId}/world.jpg`, bytes: fs.statSync(p).size, entropy: await measureEntropy(p), skipped: true };
      }
    }
    return results;
  }

  const page = await browser.newPage({ viewport: { width: 1280, height: 1600 } });
  try {
    console.log(`[Worlds] Opening ${baseUrl}/ once for ${needed.length} 3D world capture(s)...`);
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded', timeout: 35000 });
    await page.addStyleTag({ content: CLEAN_WORLD_CSS }).catch(() => {});

    // Wait for Scene3D teleport bridge to mount
    let ready = false;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      ready = await page.evaluate(() => typeof window.directTeleportTo === 'function').catch(() => false);
      if (ready) break;
      await page.waitForTimeout(500);
    }
    if (!ready) {
      console.warn('[Worlds] window.directTeleportTo did not mount within 20s; falling back to ?world= navigation.');
    }

    for (const app of needed) {
      const outPath = path.join(APP_MEDIA_ROOT, app.brandId, 'world.jpg');
      try {
        if (ready) {
          await page.evaluate(
            ({ idx }) => {
              if (window.clearActiveWorldPause) window.clearActiveWorldPause();
              window.directTeleportTo(idx, 650);
            },
            { idx: app.stationIndex }
          );
          await page.waitForTimeout(app.stationIndex === 0 ? 3800 : 3000);
        } else {
          await page.goto(`${baseUrl}/?world=${encodeURIComponent(app.worldKey)}`, {
            waitUntil: 'domcontentloaded',
            timeout: 30000,
          });
          await page.waitForTimeout(4500);
        }

        await hideWorldOverlays(page);
        await page.waitForTimeout(250);

        let buf = await page.screenshot({ type: 'jpeg', quality: 92 });
        let entropy = await measureEntropy(buf);
        if (entropy < 10) {
          // Retry once after letting WebGL shaders finish painting
          await page.waitForTimeout(2600);
          await hideWorldOverlays(page);
          buf = await page.screenshot({ type: 'jpeg', quality: 92 });
          entropy = await measureEntropy(buf);
        }

        const saved = await saveResizedJpeg(buf, outPath, 1200, 1500, 88);
        results[app.brandId] = {
          ok: saved.bytes >= 15000 && saved.entropy >= 6,
          path: `public/app-media/${app.brandId}/world.jpg`,
          ...saved,
        };
        console.log(`[Worlds] ${app.brandId} (station ${app.stationIndex}): ${Math.round(saved.bytes / 1024)}KB entropy=${saved.entropy}`);
      } catch (err) {
        results[app.brandId] = { ok: false, error: err?.message || String(err) };
        console.warn(`[Worlds] ${app.brandId} failed: ${err?.message || err}`);
      }
    }
  } finally {
    await page.close().catch(() => {});
  }

  return results;
}

export async function auditRecordedDemoVideo({ videoPath, minDurationSec = 5.0, minBytes = 80 * 1024, minMotionDelta = 0 } = {}) {
  const issues = [];
  if (!videoPath || !fs.existsSync(videoPath)) {
    return { passed: false, issues: ['Missing demo video file.'], durationSec: 0, width: 0, height: 0, bytes: 0, motionDelta: 0 };
  }
  const bytes = fs.statSync(videoPath).size;
  if (bytes < minBytes) issues.push(`Demo video too small (${bytes} bytes < ${minBytes}).`);

  let durationSec = 0;
  let width = 0;
  let height = 0;
  let codec = '';
  try {
    const { stdout } = await execFileAsync(ffprobeStatic.path, [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=codec_name,width,height:format=duration',
      '-of', 'json',
      videoPath,
    ]);
    const info = JSON.parse(stdout || '{}');
    const stream = info?.streams?.[0] || {};
    codec = String(stream.codec_name || '');
    width = Number(stream.width || 0);
    height = Number(stream.height || 0);
    durationSec = Math.round(Number(info?.format?.duration || 0) * 100) / 100;
    if (codec !== 'h264') issues.push(`Expected h264 video codec, got ${codec || 'none'}.`);
    if (width !== 1080 || height !== 1920) issues.push(`Expected 1080x1920, got ${width}x${height}.`);
    if (durationSec < minDurationSec) issues.push(`Duration too short (${durationSec}s < ${minDurationSec}s).`);
  } catch (err) {
    issues.push(`ffprobe failed: ${err?.message || err}`);
  }

  let motionDelta = 0;
  if (issues.length === 0) {
    const tmpAudit = path.join(path.dirname(videoPath), `_qa_${Date.now()}`);
    fs.mkdirSync(tmpAudit, { recursive: true });
    try {
      const ratios = [0.12, 0.31, 0.50, 0.69, 0.88];
      const timestamps = ratios.map((r) => Math.min(Math.max(0.3, durationSec * r), Math.max(0.3, durationSec - 0.25)));
      const frameMeans = [];
      const frameBufs = [];
      for (let i = 0; i < timestamps.length; i += 1) {
        const fp = path.join(tmpAudit, `f_${i}.png`);
        await execFileAsync(ffmpegStatic, [
          '-y', '-ss', timestamps[i].toFixed(2), '-i', videoPath, '-frames:v', '1', '-update', '1', fp,
        ]);
        if (!fs.existsSync(fp)) continue;
        const stats = await sharp(fp).stats();
        const ch = (stats.channels || []).slice(0, 3);
        const mean = ch.reduce((s, c) => s + (c.mean || 0), 0) / (ch.length || 1);
        const stdev = ch.reduce((s, c) => s + (c.stdev || 0), 0) / (ch.length || 1);
        frameMeans.push({ mean, stdev });
        frameBufs.push(await sharp(fp).resize(64, 114).raw().toBuffer());
      }
      if (frameMeans.length < 2) {
        issues.push('Could not extract keyframes for demo video QA.');
      } else {
        const nonBlank = frameMeans.filter((m) => m.mean >= 8 && m.stdev >= 12);
        if (nonBlank.length < frameMeans.length) {
          issues.push(`Detected blank/dark frame in demo video (${JSON.stringify(frameMeans.map((m) => ({ mean: Math.round(m.mean), stdev: Math.round(m.stdev) })))}).`);
        }
        if (frameBufs.length >= 2) {
          let maxPairDiff = 0;
          for (let i = 0; i < frameBufs.length - 1; i += 1) {
            const a = frameBufs[i];
            const b = frameBufs[i + 1];
            let diffSum = 0;
            const len = Math.min(a.length, b.length);
            for (let k = 0; k < len; k += 1) diffSum += Math.abs(a[k] - b[k]);
            const pairDiff = diffSum / (len || 1);
            if (pairDiff > maxPairDiff) maxPairDiff = pairDiff;
          }
          motionDelta = Math.round(maxPairDiff * 100) / 100;
          if (minMotionDelta > 0 && motionDelta < minMotionDelta) {
            issues.push(`Video appears static/frozen (motionDelta ${motionDelta} < ${minMotionDelta}).`);
          }
        }
      }
    } catch (err) {
      issues.push(`Frame QA failed: ${err?.message || err}`);
    } finally {
      fs.rmSync(tmpAudit, { recursive: true, force: true });
    }
  }

  return { passed: issues.length === 0, issues, durationSec, width, height, bytes, codec, motionDelta };
}

async function smoothScrollPage(page, totalPx = 650, durationMs = 2400) {
  await page.evaluate(
    async ({ delta, ms }) => {
      const start = performance.now();
      const targetEl = document.scrollingElement || document.documentElement || document.body;
      const startY = targetEl ? targetEl.scrollTop : window.scrollY;
      await new Promise((resolve) => {
        const step = (now) => {
          const p = Math.min(1, (now - start) / ms);
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          window.scrollTo(0, startY + delta * eased);
          if (targetEl) targetEl.scrollTop = startY + delta * eased;
          if (p < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      });
    },
    { delta: totalPx, ms: durationMs }
  ).catch(() => {});
}

async function applyPreSeededConsentInitScript(target) {
  await target.addInitScript(() => {
    try {
      localStorage.setItem('maya-consent', JSON.stringify({ accepted: true, timestamp: Date.now() }));
      localStorage.setItem('sentaient-consent', 'accepted');
      localStorage.setItem('maya_onboarding_seen', 'true');
      localStorage.setItem('sphinx_setup_guide_welcomed_v1', 'true');
      localStorage.setItem('sphinx_cookie_consent', 'all');
    } catch {}
  });
}

async function clickButtonMatching(page, matcher) {
  return page.evaluate((src) => {
    const re = new RegExp(src, 'i');
    const buttons = Array.from(document.querySelectorAll('button'));
    const target = buttons.find((b) => {
      const r = b.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      const hay = `${(b.textContent || '').trim()} ${b.title || ''} ${b.getAttribute('aria-label') || ''}`.replace(/\s+/g, ' ');
      return re.test(hay);
    });
    if (target) {
      try { target.click(); return true; } catch { return false; }
    }
    return false;
  }, matcher.source).catch(() => false);
}

async function closeTopOverlay(page) {
  const closed = await clickButtonMatching(
    page,
    /^(close|×|✕|x|done)$|close (?:modal|panel|sidebar|drawer|suite|guide|alert|route|preset|dialog)/i
  );
  if (!closed) await page.keyboard.press('Escape').catch(() => {});
}

export async function recordLiveAppDemoVideo({
  browser,
  app,
  targetUrl,
  fallbackUrl = null,
  outPath,
  durationSec = DEFAULT_DEMO_DURATION_SEC,
} = {}) {
  const safeDuration = Math.max(5.0, Number(durationSec) || DEFAULT_DEMO_DURATION_SEC);
  const tmpVidDir = path.join(path.dirname(outPath), `_live_vid_${Date.now()}`);
  fs.mkdirSync(tmpVidDir, { recursive: true });
  let ctx = null;
  let page = null;
  let rawWebmPath = null;
  try {
    const ctxCreatedAt = Date.now();
    ctx = await browser.newContext({
      viewport: { width: 540, height: 960 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      recordVideo: { dir: tmpVidDir, size: { width: 540, height: 960 } },
    });
    await applyPreSeededConsentInitScript(ctx);
    page = await ctx.newPage();
    const candidates = [targetUrl, fallbackUrl].filter((u, i, a) => u && a.indexOf(u) === i);
    let loaded = false;
    for (const url of candidates) {
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.addStyleTag({ content: CLEAN_DEMO_CSS }).catch(() => {});
        await page.waitForTimeout(1800);
        await handleAppModalsAndGates(page, app);
        await dismissTransientModals(page);
        await page.waitForTimeout(700);
        await dismissTransientModals(page);
        loaded = true;
        break;
      } catch {
        // try next URL
      }
    }
    if (!loaded) throw new Error(`Could not load live video target for ${app.brandId}`);

    // Pre-stage Sphinx's dramatic 3D Satellite tactical map BEFORE trimStart so frame 1 pops immediately
    if (app.brandId === 'sphinx') {
      await clickButtonMatching(page, /high-resolution|satellite/i);
      await page.waitForTimeout(1800);
      await clickButtonMatching(page, /3d ar|perspective view/i);
      await page.waitForTimeout(1800);
      await dismissTransientModals(page);
    }

    const trimStartSec = computeLiveVideoTrimStartSec(Date.now() - ctxCreatedAt);

    // Choreographed multi-screen interactive product tours (~17.5s+ after trimStart, trimmed cleanly to safeDuration)
    if (app.brandId === 'maya') {
      // 0–3.2s: Live 3D Maya VRM avatar camera angles (PORTRAIT -> 3/4 SHOT -> FULL -> PORTRAIT)
      await page.waitForTimeout(1000);
      await clickButtonMatching(page, /^3\/4 shot$/i);
      await page.waitForTimeout(1100);
      await clickButtonMatching(page, /^full$/i);
      await page.waitForTimeout(1100);
      // 3.2–6.4s: Open Customize / Avatar Studio panel
      await clickButtonMatching(page, /^customize$/i);
      await page.waitForTimeout(2400);
      await closeTopOverlay(page);
      await page.waitForTimeout(700);
      // 6.4–10.0s: Send real prompt & switch Chat -> Memory
      await clickButtonMatching(page, /^portrait$/i);
      const msgBox = page.locator('textarea, input[placeholder*="Message Maya" i]').first();
      if (await msgBox.count().catch(() => 0)) {
        await msgBox.click({ timeout: 3000 }).catch(() => {});
        await msgBox.fill('Plan my Q1 launch and draft 3 viral hooks', { timeout: 3000 }).catch(() => {});
        await page.waitForTimeout(600);
        const sent = await clickButtonMatching(page, /^send message$/i);
        if (!sent) await page.keyboard.press('Enter').catch(() => {});
        await page.waitForTimeout(1800);
      } else {
        await page.waitForTimeout(2400);
      }
      await clickButtonMatching(page, /^memory$/i);
      await page.waitForTimeout(1300);
      // 10.0–13.8s: Showcase Tools / Habits / Studio surfaces
      const openedTools = await clickButtonMatching(page, /^tools$/i);
      await page.waitForTimeout(1800);
      if (openedTools) await closeTopOverlay(page);
      const openedApps = await clickButtonMatching(page, /^apps$/i);
      await page.waitForTimeout(1900);
      if (openedApps) await closeTopOverlay(page);
      // 13.8–17.8s: Return to live 3D Maya stage with active chat
      await clickButtonMatching(page, /^chat$/i);
      await page.waitForTimeout(1000);
      await clickButtonMatching(page, /^3\/4 shot$/i);
      await page.waitForTimeout(2400);
    } else if (app.brandId === 'sphinx') {
      // 0–3.6s: Live 3D AR Satellite map zoom, pan & rotate
      await clickButtonMatching(page, /^zoom in$/i);
      await page.waitForTimeout(700);
      await page.mouse.move(270, 480);
      await page.mouse.down();
      await page.mouse.move(190, 410, { steps: 14 });
      await page.mouse.up();
      await page.waitForTimeout(800);
      await clickButtonMatching(page, /rotate map clockwise/i);
      await page.waitForTimeout(1100);
      // 3.6–7.4s: Open Tactical Layers Sidebar & scroll live OSINT Data Points
      await clickButtonMatching(page, /open tactical layers/i);
      await page.waitForTimeout(1100);
      await page.evaluate(() => {
        const scrollable = Array.from(document.querySelectorAll('div, aside, section')).find(
          (el) => el.scrollHeight > el.clientHeight + 120 && el.getBoundingClientRect().height > 300
        );
        if (scrollable) scrollable.scrollTo({ top: 380, behavior: 'smooth' });
      }).catch(() => {});
      await page.waitForTimeout(2100);
      await clickButtonMatching(page, /close tactical layers|hide layers|open tactical layers/i);
      await page.waitForTimeout(600);
      // 7.4–10.8s: Open Tactical Defense / Mission Presets suite
      const openedSuite = await clickButtonMatching(page, /tactical mission presets/i);
      await page.waitForTimeout(2600);
      if (openedSuite) await closeTopOverlay(page);
      await page.waitForTimeout(500);
      // 10.8–14.2s: Open Multi-Channel Tactical Alert Command Center (or Route Planning)
      const openedAlert = await clickButtonMatching(page, /multi-channel tactical alert command/i);
      await page.waitForTimeout(2700);
      if (openedAlert) await closeTopOverlay(page);
      await page.waitForTimeout(500);
      // 14.2–17.8s: Tactical Dark -> Satellite switch & sweeping pan finale
      await clickButtonMatching(page, /dark gray|tactical dark/i);
      await page.waitForTimeout(1300);
      await clickButtonMatching(page, /high-resolution|satellite/i);
      await page.mouse.move(220, 440);
      await page.mouse.down();
      await page.mouse.move(320, 520, { steps: 14 });
      await page.mouse.up();
      await page.waitForTimeout(1800);
    } else if (app.brandId === 'mindwave') {
      await smoothScrollPage(page, 280, 2200);
      await clickButtonMatching(page, /theta|alpha|delta|gamma|focus/i);
      await page.waitForTimeout(2800);
      await smoothScrollPage(page, 460, 3200);
      await page.waitForTimeout(2400);
      await smoothScrollPage(page, 420, 3200);
      await page.waitForTimeout(2200);
      await smoothScrollPage(page, -380, 2200);
    } else if (app.brandId === 'interstellar') {
      await page.waitForTimeout(2200);
      await clickButtonMatching(page, /missions|starmap|base|fly/i);
      await page.waitForTimeout(3400);
      await smoothScrollPage(page, 360, 2800);
      await page.waitForTimeout(2800);
      await clickButtonMatching(page, /fleet|ship|hangar|radar/i);
      await page.waitForTimeout(3400);
      await page.waitForTimeout(2800);
    } else if (app.brandId === 'autopilot' && app.secondaryAppUrl) {
      await smoothScrollPage(page, 380, 2800);
      await page.waitForTimeout(1800);
      const baseOrigin = new URL(page.url()).origin;
      await page.goto(`${baseOrigin}${app.secondaryAppUrl}`, { waitUntil: 'domcontentloaded', timeout: 22000 }).catch(() => {});
      await page.addStyleTag({ content: CLEAN_DEMO_CSS }).catch(() => {});
      await page.waitForTimeout(2800);
      await smoothScrollPage(page, 480, 3400);
      await page.waitForTimeout(2400);
      await smoothScrollPage(page, 420, 3200);
      await page.waitForTimeout(1800);
    } else {
      await smoothScrollPage(page, 460, 3200);
      await page.waitForTimeout(1800);
      await smoothScrollPage(page, 520, 3400);
      await page.waitForTimeout(1800);
      await smoothScrollPage(page, 460, 3200);
      await page.waitForTimeout(1800);
      await smoothScrollPage(page, -360, 2400);
    }

    const vid = page.video();
    await page.close();
    page = null;
    await ctx.close();
    ctx = null;
    rawWebmPath = vid ? await vid.path() : null;
    if (!rawWebmPath || !fs.existsSync(rawWebmPath)) {
      throw new Error(`Playwright recordVideo produced no file for ${app.brandId}`);
    }

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    await execFileAsync(
      ffmpegStatic,
      [
        '-y',
        '-ss', String(trimStartSec),
        '-i', rawWebmPath,
        '-t', String(safeDuration),
        '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,format=yuv420p',
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-crf', '22',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        '-an',
        outPath,
      ],
      { timeout: 150000 }
    );

    const qa = await auditRecordedDemoVideo({
      videoPath: outPath,
      minDurationSec: Math.max(12.0, safeDuration - 2.0),
      minMotionDelta: 3.0,
    });
    return { ok: qa.passed, captureMode: 'playwright_live_video', ...qa };
  } catch (err) {
    return { ok: false, captureMode: 'playwright_live_video', issues: [err?.message || String(err)], durationSec: 0, width: 0, height: 0, bytes: 0, motionDelta: 0 };
  } finally {
    if (page) await page.close().catch(() => {});
    if (ctx) await ctx.close().catch(() => {});
    fs.rmSync(tmpVidDir, { recursive: true, force: true });
  }
}

export async function captureAppDemoMedia({
  browser,
  baseUrl,
  app,
  force = false,
  fallbackBaseUrl = null,
  liveVideo = false,
  durationSec = DEFAULT_DEMO_DURATION_SEC,
} = {}) {
  const dir = path.join(APP_MEDIA_ROOT, app.brandId);
  const demo1Path = path.join(dir, 'demo_01.jpg');
  const demo2Path = path.join(dir, 'demo_02.jpg');
  const videoPath = path.join(dir, 'demo.mp4');
  const worldPath = path.join(dir, 'world.jpg');

  const alreadyComplete =
    !force &&
    fs.existsSync(demo1Path) && fs.statSync(demo1Path).size > 15000 &&
    fs.existsSync(demo2Path) && fs.statSync(demo2Path).size > 15000 &&
    fs.existsSync(videoPath) && fs.statSync(videoPath).size > 30000;

  if (alreadyComplete) {
    return {
      ok: true,
      skipped: true,
      demo01: { path: `public/app-media/${app.brandId}/demo_01.jpg`, bytes: fs.statSync(demo1Path).size, entropy: await measureEntropy(demo1Path), width: 1200, height: 1500 },
      demo02: { path: `public/app-media/${app.brandId}/demo_02.jpg`, bytes: fs.statSync(demo2Path).size, entropy: await measureEntropy(demo2Path), width: 1200, height: 1500 },
      video: { path: `public/app-media/${app.brandId}/demo.mp4`, bytes: fs.statSync(videoPath).size, width: 1080, height: 1920, durationSec },
    };
  }

  fs.mkdirSync(dir, { recursive: true });
  const tmpDir = path.join(dir, '_tmp_frames');
  fs.mkdirSync(tmpDir, { recursive: true });

  const page = await browser.newPage({
    viewport: { width: 960, height: 1200 },
    deviceScaleFactor: 1.5,
  });
  await applyPreSeededConsentInitScript(page);
  const orderedBases = app.preferLocalDist
    ? [fallbackBaseUrl, baseUrl]
    : [baseUrl, fallbackBaseUrl];
  const tryBaseUrls = orderedBases.filter((u, i, a) => u && a.indexOf(u) === i);

  try {
    let loadedUrl = null;
    let usingSandbox = false;
    let usingCompanionMockups = false;

    const companionAbs = Array.isArray(app.companionUiAssets)
      ? app.companionUiAssets.map((rel) => path.join(REPO_ROOT, rel)).filter((p) => fs.existsSync(p))
      : [];

    if (app.demoMode === 'ecosystem_sandbox' && app.sandboxKey) {
      if (companionAbs.length >= 2) {
        usingCompanionMockups = true;
        loadedUrl = tryBaseUrls[0] || baseUrl;
      } else {
        for (const rootUrl of tryBaseUrls) {
          try {
            await openEcosystemSandboxView(page, rootUrl, app.sandboxKey);
            loadedUrl = rootUrl;
            usingSandbox = true;
            break;
          } catch (err) {
            console.warn(`[Demo] ${app.brandId} sandbox failed at ${rootUrl}: ${err?.message || err}`);
          }
        }
      }
    } else {
      for (const rootUrl of tryBaseUrls) {
        const targetUrl = `${rootUrl}${app.appUrl}`;
        try {
          await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 28000 });
          if (app.isWorldApp) {
            await page.waitForTimeout(4800);
            await hideWorldOverlays(page);
          } else {
            await page.addStyleTag({ content: CLEAN_DEMO_CSS }).catch(() => {});
            await page.waitForTimeout(3400);
            await handleAppModalsAndGates(page, app);
          }

          const pageText = await page.evaluate(() => (document.body?.innerText || '').slice(0, 1200)).catch(() => '');
          const hitErrorOrLogin =
            /Recovery Shield Active|Failed to resolve module specifier|Terminal Access Gate|Log in to map your network/i.test(pageText);

          if (hitErrorOrLogin && app.demoMode === 'direct_with_sandbox_fallback' && app.sandboxKey) {
            console.warn(`[Demo] ${app.brandId} hit gate/error at ${targetUrl}; switching to interactive sandbox.`);
            await openEcosystemSandboxView(page, fallbackBaseUrl || rootUrl, app.sandboxKey);
            loadedUrl = fallbackBaseUrl || rootUrl;
            usingSandbox = true;
            break;
          }

          const testShot = await page.screenshot({ type: 'jpeg', quality: 85 });
          const testEntropy = await measureEntropy(testShot);
          if (testEntropy >= 8) {
            loadedUrl = rootUrl;
            break;
          }
          await page.waitForTimeout(2600);
          const testShot2 = await page.screenshot({ type: 'jpeg', quality: 85 });
          if ((await measureEntropy(testShot2)) >= 6) {
            loadedUrl = rootUrl;
            break;
          }
        } catch (err) {
          console.warn(`[Demo] ${app.brandId} failed at ${targetUrl}: ${err?.message || err}`);
        }
      }
    }

    if (!loadedUrl) {
      throw new Error(`Could not capture non-blank frame for ${app.brandId}`);
    }

    if (usingCompanionMockups) {
      const buf1 = fs.readFileSync(companionAbs[0]);
      const buf2 = fs.readFileSync(companionAbs[1]);
      const d1Meta = await saveResizedJpeg(buf1, demo1Path, 1200, 1500, 88);
      const d2Meta = await saveResizedJpeg(buf2, demo2Path, 1200, 1500, 88);
      const seqPaths = [];
      if (fs.existsSync(worldPath) && fs.statSync(worldPath).size > 15000) seqPaths.push(worldPath);
      const f0 = path.join(tmpDir, 'seq_0.jpg');
      const f1 = path.join(tmpDir, 'seq_1.jpg');
      await saveResizedJpeg(buf1, f0, 1080, 1920, 82);
      await saveResizedJpeg(buf2, f1, 1080, 1920, 82);
      seqPaths.push(f0, f1);
      for (let i = 2; i < companionAbs.length; i += 1) {
        const fi = path.join(tmpDir, `seq_${i}.jpg`);
        await saveResizedJpeg(fs.readFileSync(companionAbs[i]), fi, 1080, 1920, 80);
        seqPaths.push(fi);
      }
      const videoMeta = await encodeDemoVideoFromFrames({
        framePaths: seqPaths.slice(0, 6),
        outPath: videoPath,
        width: 1080,
        height: 1920,
        fps: 24,
        totalSec: durationSec,
      });
      console.log(
        `[Demo] ${app.brandId} (ui_mockups): demo_01=${Math.round(d1Meta.bytes / 1024)}KB (e=${d1Meta.entropy}), demo_02=${Math.round(d2Meta.bytes / 1024)}KB (e=${d2Meta.entropy}), demo.mp4=${Math.round(videoMeta.bytes / 1024)}KB`
      );
      return {
        ok: true,
        demo01: { path: `public/app-media/${app.brandId}/demo_01.jpg`, ...d1Meta },
        demo02: { path: `public/app-media/${app.brandId}/demo_02.jpg`, ...d2Meta },
        video: { path: `public/app-media/${app.brandId}/demo.mp4`, ...videoMeta },
      };
    }

    // 1. Primary inside-app demo screenshot
    const raw1 = await page.screenshot({ type: 'jpeg', quality: 92 });
    const d1Meta = await saveResizedJpeg(raw1, demo1Path, 1200, 1500, 88);

    // 2. Capture 6 live motion sequence frames + secondary shot
    const seqPaths = [];
    if (fs.existsSync(worldPath) && fs.statSync(worldPath).size > 15000) {
      seqPaths.push(worldPath);
    }

    const f0 = path.join(tmpDir, 'seq_0.jpg');
    await saveResizedJpeg(raw1, f0, 1080, 1920, 82);
    seqPaths.push(f0);

    if (app.secondaryAppUrl && !usingSandbox) {
      await page.goto(`${loadedUrl}${app.secondaryAppUrl}`, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
      await page.addStyleTag({ content: CLEAN_DEMO_CSS }).catch(() => {});
      await page.waitForTimeout(2800);
      await dismissTransientModals(page);
    } else if (app.demoAction?.kind === 'world_pan') {
      await page.mouse.move(480, 600);
      await page.mouse.down();
      await page.mouse.move(650, 560, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(1400);
    } else if (app.brandId === 'mindwave') {
      await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          /theta|alpha|delta|sleep|deep|gamma/i.test(b.textContent || '')
        );
        if (btn) btn.click();
      }).catch(() => {});
      await scrollAppContent(page, 380);
      await page.waitForTimeout(1400);
    } else if (app.brandId === 'interstellar') {
      await page.evaluate(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          /FLY|MISSIONS|BASE|STARMAP/i.test(b.textContent || '')
        );
        if (btn) btn.click();
      }).catch(() => {});
      await page.waitForTimeout(1600);
    } else {
      await scrollAppContent(page, app.demoAction?.stepY || 440);
      await page.waitForTimeout(1400);
    }

    const raw2 = await page.screenshot({ type: 'jpeg', quality: 92 });
    const d2Meta = await saveResizedJpeg(raw2, demo2Path, 1200, 1500, 88);

    const f1 = path.join(tmpDir, 'seq_1.jpg');
    await saveResizedJpeg(raw2, f1, 1080, 1920, 82);
    seqPaths.push(f1);

    for (let s = 2; s < 5; s += 1) {
      await scrollAppContent(page, 320);
      await page.waitForTimeout(600);
      const rawS = await page.screenshot({ type: 'jpeg', quality: 84 });
      const fsPath = path.join(tmpDir, `seq_${s}.jpg`);
      await saveResizedJpeg(rawS, fsPath, 1080, 1920, 80);
      seqPaths.push(fsPath);
    }

    let videoMeta = null;
    let captureMode = 'frame_pan_fallback';
    if (liveVideo && !usingSandbox && !usingCompanionMockups) {
      const liveTarget = `${loadedUrl}${app.appUrl}`;
      const liveFallback = fallbackBaseUrl ? `${fallbackBaseUrl}${app.appUrl}` : null;
      const liveRes = await recordLiveAppDemoVideo({
        browser,
        app,
        targetUrl: liveTarget,
        fallbackUrl: liveFallback,
        outPath: videoPath,
        durationSec,
      });
      if (liveRes.ok) {
        videoMeta = { bytes: liveRes.bytes, width: liveRes.width, height: liveRes.height, durationSec: liveRes.durationSec, captureMode: 'playwright_live_video', motionDelta: liveRes.motionDelta };
        captureMode = 'playwright_live_video';
      } else {
        console.warn(`[Demo] ${app.brandId} live video QA fallback (${(liveRes.issues || []).join('; ')}) -> using frame pan.`);
      }
    }
    if (!videoMeta) {
      const enc = await encodeDemoVideoFromFrames({
        framePaths: seqPaths.slice(0, 6),
        outPath: videoPath,
        width: 1080,
        height: 1920,
        fps: 24,
        totalSec: durationSec,
      });
      videoMeta = { ...enc, durationSec, captureMode: 'frame_pan_fallback' };
    }

    console.log(
      `[Demo] ${app.brandId}${usingSandbox ? ' (sandbox)' : ''} [${captureMode}]: demo_01=${Math.round(d1Meta.bytes / 1024)}KB (e=${d1Meta.entropy}), demo_02=${Math.round(d2Meta.bytes / 1024)}KB (e=${d2Meta.entropy}), demo.mp4=${Math.round(videoMeta.bytes / 1024)}KB (${videoMeta.durationSec}s)`
    );

    return {
      ok: true,
      captureMode,
      demo01: { path: `public/app-media/${app.brandId}/demo_01.jpg`, ...d1Meta },
      demo02: { path: `public/app-media/${app.brandId}/demo_02.jpg`, ...d2Meta },
      video: { path: `public/app-media/${app.brandId}/demo.mp4`, ...videoMeta },
    };
  } finally {
    await page.close().catch(() => {});
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export async function buildRegistryFromDisk({ baseUrl = 'https://sentaient.com', dnaConfig = null } = {}) {
  let dnaBrands = dnaConfig?.brands || null;
  if (!dnaBrands) {
    try {
      const dnaPath = path.join(REPO_ROOT, 'autopilot', 'publisher', 'config', 'brand-creative-dna.json');
      dnaBrands = JSON.parse(fs.readFileSync(dnaPath, 'utf-8'))?.brands || {};
    } catch {
      dnaBrands = {};
    }
  }

  const brands = {};
  for (const app of CONNECTED_APP_CATALOG) {
    const dir = path.join(APP_MEDIA_ROOT, app.brandId);
    const assets = [];

    const worldRel = `public/app-media/${app.brandId}/world.jpg`;
    const worldAbs = path.join(REPO_ROOT, worldRel);
    if (fs.existsSync(worldAbs)) {
      assets.push({
        path: worldRel,
        type: 'world_3d',
        role: '3d_world_showcase',
        label: `${app.name} 3D World`,
        tags: app.worldTags,
        width: 1200,
        height: 1500,
        bytes: fs.statSync(worldAbs).size,
      });
    }

    for (const [idx, fname] of ['demo_01.jpg', 'demo_02.jpg'].entries()) {
      const rel = `public/app-media/${app.brandId}/${fname}`;
      const abs = path.join(REPO_ROOT, rel);
      if (fs.existsSync(abs)) {
        assets.push({
          path: rel,
          type: 'app_demo_ui',
          role: idx === 0 ? 'primary_app_demo' : 'secondary_app_demo',
          label: idx === 0 ? `${app.name} Live Interface` : `${app.name} Interactive View`,
          tags: app.demoTags,
          width: 1200,
          height: 1500,
          bytes: fs.statSync(abs).size,
        });
      }
    }

    const dnaGallery = Array.isArray(dnaBrands[app.brandId]?.heroGallery)
      ? dnaBrands[app.brandId].heroGallery
      : [];
    for (const rel of dnaGallery) {
      if (!rel || rel.startsWith('public/app-media/')) continue;
      const abs = path.join(REPO_ROOT, rel);
      if (fs.existsSync(abs)) {
        assets.push({
          path: rel,
          type: 'editorial_keyart',
          role: 'editorial_hero',
          label: path.basename(rel),
          tags: ['editorial', 'keyart', 'brand'],
          bytes: fs.statSync(abs).size,
        });
      }
    }

    const vidRel = `public/app-media/${app.brandId}/demo.mp4`;
    const vidAbs = path.join(REPO_ROOT, vidRel);
    if (fs.existsSync(vidAbs)) {
      let probedDurationSec = DEFAULT_DEMO_DURATION_SEC;
      try {
        const probeRaw = await execFileAsync(ffprobeStatic.path, [
          '-v', 'error',
          '-show_entries', 'format=duration',
          '-of', 'default=noprint_wrappers=1:nokey=1',
          vidAbs,
        ]);
        const d = Number(String(probeRaw.stdout || '').trim());
        if (Number.isFinite(d) && d > 0) probedDurationSec = Math.round(d * 100) / 100;
      } catch {}
      assets.push({
        path: vidRel,
        type: 'app_demo_video',
        role: 'in_app_demo_reel_clip',
        label: `${app.name} Demo Video`,
        tags: [...app.demoTags, 'video', 'reel'],
        width: 1080,
        height: 1920,
        durationSec: probedDurationSec,
        captureMode: 'playwright_live_video',
        bytes: fs.statSync(vidAbs).size,
      });
    }

    brands[app.brandId] = {
      brandId: app.brandId,
      name: app.name,
      worldKey: app.worldKey,
      stationIndex: app.stationIndex,
      worldUrl: `${baseUrl}/?world=${app.worldKey}`,
      appUrl: app.appUrl.startsWith('/') ? `${baseUrl}${app.appUrl}` : app.appUrl,
      secondaryAppUrl: app.secondaryAppUrl ? `${baseUrl}${app.secondaryAppUrl}` : null,
      connected: true,
      hasWorld3d: fs.existsSync(worldAbs),
      hasDemoImages: fs.existsSync(path.join(dir, 'demo_01.jpg')),
      hasDemoVideo: fs.existsSync(vidAbs),
      capturedAt: new Date().toISOString(),
      assets,
    };
  }

  return {
    version: '1.0.0',
    updatedAt: new Date().toISOString(),
    baseUrl,
    totalApps: Object.keys(brands).length,
    brands,
  };
}

export function writeAppMediaRegistry(registry) {
  fs.mkdirSync(path.dirname(REGISTRY_CONFIG_PATH), { recursive: true });
  fs.mkdirSync(path.dirname(REGISTRY_PUBLIC_PATH), { recursive: true });
  const json = JSON.stringify(registry, null, 2);
  fs.writeFileSync(REGISTRY_CONFIG_PATH, json, 'utf-8');
  fs.writeFileSync(REGISTRY_PUBLIC_PATH, json, 'utf-8');
  return { configPath: REGISTRY_CONFIG_PATH, publicPath: REGISTRY_PUBLIC_PATH };
}

async function runCli() {
  const args = parseCliArgs();
  const targets = args.brands.length > 0
    ? CONNECTED_APP_CATALOG.filter((a) => args.brands.includes(a.brandId))
    : CONNECTED_APP_CATALOG;

  if (targets.length === 0) {
    console.error(`No matching apps for --brand=${args.brands.join(',')}`);
    process.exit(1);
  }

  let localServer = null;
  let browser = null;
  try {
    localServer = await startLocalDistServer();
    const activeBaseUrl = args.useLocalDist ? localServer.baseUrl : args.baseUrl;
    const fallbackBaseUrl = args.useLocalDist ? null : localServer.baseUrl;
    browser = await launchHarvesterBrowser();

    if (!args.demosOnly) {
      await captureAllAppWorlds({
        browser,
        baseUrl: activeBaseUrl,
        targets,
        force: args.force,
      });
    }

    if (!args.worldsOnly) {
      for (const app of targets) {
        try {
          await captureAppDemoMedia({
            browser,
            baseUrl: activeBaseUrl,
            fallbackBaseUrl,
            app,
            force: args.force,
            liveVideo: args.liveVideo,
            durationSec: args.durationSec,
          });
        } catch (err) {
          console.warn(`[Demo] ${app.brandId} FAILED: ${err?.message || err}`);
        }
      }
    }

    const registry = await buildRegistryFromDisk({ baseUrl: args.baseUrl });
    const written = writeAppMediaRegistry(registry);
    const complete = Object.values(registry.brands).filter((b) => b.hasWorld3d && b.hasDemoImages && b.hasDemoVideo).length;
    console.log(`[Registry] Wrote ${written.configPath} & ${written.publicPath} (${complete}/${registry.totalApps} apps complete).`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (localServer?.server) {
      localServer.server.closeAllConnections?.();
      localServer.server.close();
    }
  }
}

const isDirectRun = (() => {
  try {
    return Boolean(process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)));
  } catch {
    return false;
  }
})();
if (isDirectRun) {
  runCli().catch((err) => {
    console.error('[Harvester] Fatal error:', err);
    process.exit(1);
  });
}
