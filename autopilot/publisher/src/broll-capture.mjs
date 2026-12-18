import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import sharp from 'sharp';
import ffmpegStatic from 'ffmpeg-static';
import { REPO_ROOT } from './env.mjs';
import { findChromeExecutable } from './avatar-3d-renderer.mjs';

const execFileAsync = promisify(execFile);

/**
 * Captures up to 4 crisp scrolling PNG screenshots of the live SentAIent web app
 * for use inside the 3D device frame during Beat 2 of the Broadcast Studio Engine.
 * Never falls back to AI-gibberish hero montage images when offline.
 */
export async function captureLiveProductFrames({
  brand,
  outDir,
  count = 4,
  width = 720,
  height = 1280,
  enabled = true,
} = {}) {
  if (!enabled || !brand?.webUrl) {
    return {
      captured: false,
      mode: enabled ? 'native_ui_showcase' : 'disabled',
      framePaths: [],
    };
  }

  fs.mkdirSync(outDir, { recursive: true });
  const framePaths = [];
  let browser = null;

  try {
    let puppeteerMod;
    try {
      puppeteerMod = (await import('puppeteer')).default;
    } catch {
      puppeteerMod = (await import('puppeteer-core')).default;
    }

    try {
      browser = await puppeteerMod.launch({
        headless: 'shell',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--use-gl=angle',
          '--use-angle=swiftshader',
          '--enable-webgl',
          '--ignore-gpu-blocklist',
          '--mute-audio',
        ],
        timeout: 45000,
      });
    } catch {
      const chromePath = findChromeExecutable();
      browser = await puppeteerMod.launch({
        headless: 'new',
        ...(chromePath ? { executablePath: chromePath } : {}),
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--mute-audio'],
        timeout: 20000,
      });
    }

    const page = await browser.newPage();
    await page.setViewport({ width: 430, height: 932, deviceScaleFactor: 2 });
    await page.goto(brand.webUrl, { waitUntil: 'networkidle2', timeout: 18000 }).catch(() =>
      page.goto(brand.webUrl, { waitUntil: 'domcontentloaded', timeout: 12000 })
    );
    // Allow 3D WebGL portals / hydrated app shells to paint fully before first shot
    await new Promise((r) => setTimeout(r, 3200));

    // Dismiss common cookie/welcome modals gracefully before capturing UI frames
    await page
      .evaluate(() => {
        const selectors = [
          'button[aria-label*="close" i]',
          'button[aria-label*="dismiss" i]',
          '[data-dismiss="modal"]',
        ];
        for (const sel of selectors) {
          document.querySelectorAll(sel).forEach((el) => el.click?.());
        }
      })
      .catch(() => {});

    const safeCount = Math.max(1, Math.min(4, Number(count) || 4));
    const rawPaths = [];
    for (let i = 0; i < safeCount; i += 1) {
      const framePath = path.join(outDir, `product_frame_${i}.png`);
      const rawShot = await page.screenshot({ type: 'png' });
      await sharp(rawShot)
        .resize(width, height, { fit: 'cover', position: 'top' })
        .png({ compressionLevel: 7 })
        .toFile(framePath);
      rawPaths.push(framePath);
      await page.evaluate((step) => window.scrollBy({ top: step, behavior: 'instant' }), 420);
      await new Promise((r) => setTimeout(r, 850));
    }

    // Drop blank pre-paint WebGL frames (<220KB) whenever rich frames (>260KB) were captured
    const sized = rawPaths.map((p) => ({ p, bytes: fs.existsSync(p) ? fs.statSync(p).size : 0 }));
    const richFrames = sized.filter((x) => x.bytes >= 220000).map((x) => x.p);
    framePaths.push(...(richFrames.length > 0 ? richFrames : sized.map((x) => x.p)));

    return {
      captured: framePaths.length > 0,
      mode: framePaths.length > 0 ? 'live_product_screens' : 'native_ui_showcase',
      framePaths,
    };
  } catch (err) {
    console.warn(`[ProductCapture] Live browser capture unavailable (${err.message}); using crisp native UI showcase.`);
    return {
      captured: false,
      mode: 'native_ui_showcase',
      framePaths: [],
    };
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}

/**
 * Captures live browser screenshots of a SentAIent web app when Puppeteer + Chromium
 * are available and `enabled` is true, compiling them into a smooth walkthrough clip
 * ready for PiP compositing. Falls back gracefully to animated local hero frames.
 */
export async function captureLiveWebBroll({
  brand,
  outDir,
  durationSec = 8,
  width = 460,
  height = 820,
  enabled = false,
} = {}) {
  if (!enabled) {
    return { captured: false, mode: 'disabled', brollPath: null };
  }

  fs.mkdirSync(outDir, { recursive: true });
  const frames = [];
  let mode = 'hero_fallback';

  try {
    const { default: puppeteer } = await import('puppeteer');
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
      timeout: 10000,
    });

    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 430, height: 932, deviceScaleFactor: 2 });
      await page.goto(brand.webUrl, { waitUntil: 'domcontentloaded', timeout: 12000 });
      await new Promise((r) => setTimeout(r, 1200));

      for (let i = 0; i < 4; i += 1) {
        const framePath = path.join(outDir, `${brand.id}_broll_frame_${i}.png`);
        const rawShot = await page.screenshot({ type: 'png' });
        await sharp(rawShot)
          .resize(width, height, { fit: 'cover', position: 'top' })
          .png()
          .toFile(framePath);
        frames.push(framePath);
        await page.evaluate((step) => window.scrollBy(0, step), 380);
        await new Promise((r) => setTimeout(r, 350));
      }
      mode = 'live_puppeteer';
    } finally {
      await browser.close();
    }
  } catch (err) {
    console.warn(`[BRoll] Live Chromium capture unavailable (${err.message}); using stylized hero walkthrough.`);
  }

  if (frames.length === 0) {
    const heroCandidates = (brand?.heroAssets || [])
      .map((rel) => path.join(REPO_ROOT, rel))
      .filter((p) => fs.existsSync(p));

    for (let i = 0; i < Math.max(1, heroCandidates.length); i += 1) {
      const src = heroCandidates[i];
      if (!src) continue;
      const framePath = path.join(outDir, `${brand.id}_broll_fallback_${i}.png`);
      await sharp(src)
        .resize(width, height, { fit: 'cover', position: i % 2 === 0 ? 'center' : 'top' })
        .png()
        .toFile(framePath);
      frames.push(framePath);
    }
  }

  if (frames.length === 0) {
    return { captured: false, mode: 'no_assets', brollPath: null };
  }

  const perSeg = Math.max(1.5, Math.round((durationSec / frames.length) * 100) / 100);
  const brollPath = path.join(outDir, `${brand.id}_broll_pip.mp4`);
  const inputs = [];
  const filters = [];

  for (let i = 0; i < frames.length; i += 1) {
    inputs.push('-loop', '1', '-t', String(perSeg), '-i', frames[i]);
    filters.push(`[${i}:v]scale=${width}:${height},fps=30,format=yuv420p,setsar=1[b${i}]`);
  }
  const concatLabels = frames.map((_, i) => `[b${i}]`).join('');
  const filterComplex = `${filters.join(';')};${concatLabels}concat=n=${frames.length}:v=1:a=0[bout]`;

  await execFileAsync(ffmpegStatic, [
    '-y',
    ...inputs,
    '-filter_complex', filterComplex,
    '-map', '[bout]',
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-pix_fmt', 'yuv420p',
    brollPath,
  ]);

  return {
    captured: true,
    mode,
    frameCount: frames.length,
    brollPath,
  };
}
