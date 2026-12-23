#!/usr/bin/env node
/**
 * Captures clean real WebGL 3D portrait thumbnails (400x400 PNG) for all non-enterprise avatars
 * using headless Chromium (SwiftShader) + local Vite preview server.
 * Saves identically to public/avatars/thumbs/ and maya/public/avatars/thumbs/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const PORT = 4182;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const ROOT_OUT = path.resolve('public/avatars/thumbs');
const MAYA_OUT = path.resolve('maya/public/avatars/thumbs');

fs.mkdirSync(ROOT_OUT, { recursive: true });
fs.mkdirSync(MAYA_OUT, { recursive: true });

const TARGETS = [
  { slug: 'vrm1-sample', id: '/avatars/vrm1-sample.vrm', framing: 'face', waitMs: 1400 },
  { slug: 'avatar-sample-a', id: '/avatars/avatar-sample-a.vrm', framing: 'face', waitMs: 3200 },
  { slug: 'avatar-sample-b', id: '/avatars/avatar-sample-b.vrm', framing: 'face', waitMs: 1400 },
  { slug: 'avatar-sample-c', id: '/avatars/avatar-sample-c.vrm', framing: 'face', waitMs: 900 },
  { slug: 'avatar-sample-d', id: '/avatars/avatar-sample-d.vrm', framing: 'face', waitMs: 1400 },
  { slug: 'alicia-solid', id: '/avatars/alicia-solid.vrm', framing: 'face', waitMs: 1400 },
  { slug: 'seed-san', id: '/avatars/seed-san.vrm', framing: 'face', waitMs: 1400 },
  { slug: 'robot-expressive', id: '/avatars/robot-expressive.glb', framing: 'full', waitMs: 1600 },
  { slug: 'cyber-xbot', id: '/avatars/cyber-xbot.glb', framing: 'face', waitMs: 1200 },
  { slug: 'sculpt-bust', id: '/avatars/sculpt-bust.glb', framing: 'portrait', waitMs: 1200 },
  { slug: 'neural-orb', id: 'procedural://neural-orb', framing: 'face', waitMs: 1000 },
  { slug: 'quantum-chronos', id: 'procedural://quantum-chronos', framing: 'face', waitMs: 1000 },
  { slug: 'sovereign-monolith', id: 'procedural://sovereign-monolith', framing: 'face', waitMs: 1000 },
  { slug: 'lumi-bot', id: 'procedural://lumi-bot', framing: 'face', waitMs: 1000 },
  { slug: 'orion-automaton', id: 'procedural://orion-automaton', framing: 'face', waitMs: 1000 },
  { slug: 'kitsune-spirit', id: 'procedural://kitsune-spirit', framing: 'face', waitMs: 1000 },
  { slug: 'sylph-flora', id: 'procedural://sylph-flora', framing: 'face', waitMs: 1000 },
  { slug: 'nova-celestial', id: 'procedural://nova-celestial', framing: 'face', waitMs: 1000 },
  { slug: 'draco-hatchling', id: 'procedural://draco-hatchling', framing: 'face', waitMs: 1000 },
  { slug: 'everyday-barista', id: '/avatars/everyday/everyday-barista.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-founder', id: '/avatars/everyday/everyday-founder.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-nurse', id: '/avatars/everyday/everyday-nurse.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-architect', id: '/avatars/everyday/everyday-architect.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-teacher', id: '/avatars/everyday/everyday-teacher.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-designer', id: '/avatars/everyday/everyday-designer.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-engineer', id: '/avatars/everyday/everyday-engineer.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-parent', id: '/avatars/everyday/everyday-parent.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-photographer', id: '/avatars/everyday/everyday-photographer.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-bookseller', id: '/avatars/everyday/everyday-bookseller.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-gradstudent', id: '/avatars/everyday/everyday-gradstudent.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-counselor', id: '/avatars/everyday/everyday-counselor.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-craftsman', id: '/avatars/everyday/everyday-craftsman.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-musician', id: '/avatars/everyday/everyday-musician.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-retiree', id: '/avatars/everyday/everyday-retiree.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-snowboarder', id: '/avatars/everyday/everyday-snowboarder.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-skateboarder', id: '/avatars/everyday/everyday-skateboarder.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-yoga', id: '/avatars/everyday/everyday-yoga.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-runner', id: '/avatars/everyday/everyday-runner.glb', framing: 'three_quarter', waitMs: 1600 },
  { slug: 'everyday-tennis', id: '/avatars/everyday/everyday-tennis.glb', framing: 'three_quarter', waitMs: 1200 },
];

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  const preview = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: false,
  });
  preview.stdout.on('data', (d) => process.stdout.write(`[vite] ${d}`));
  preview.stderr.on('data', (d) => process.stderr.write(`[vite-err] ${d}`));

  let browser;
  try {
    await waitForServer(`${BASE_URL}/embed/maya/index.html`);
    browser = await chromium.launch({
      headless: true,
      executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--mute-audio'],
    });

    const context = await browser.newContext({
      viewport: { width: 520, height: 520 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    const filters = process.argv.slice(2).map((s) => s.trim()).filter(Boolean);
    const activeTargets = filters.length
      ? TARGETS.filter((t) => filters.some((f) => t.slug.startsWith(f) || t.slug === f))
      : TARGETS;

    for (const target of activeTargets) {
      const outA = path.join(ROOT_OUT, `${target.slug}.png`);
      const outB = path.join(MAYA_OUT, `${target.slug}.png`);
      const url = `${BASE_URL}/embed/maya/?avatar=${encodeURIComponent(target.id)}&framing=${target.framing}`;
      console.log(`Capturing ${target.slug} -> ${url}`);

      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForSelector('canvas', { timeout: 25000 });

      // Wait until loading indicator disappears (best effort)
      await page
        .waitForFunction(
          () =>
            !document.body.innerText.includes('Loading 3D') &&
            !document.body.innerText.includes('Preparing Maya') &&
            !document.body.innerText.includes('Loading Maya'),
          { timeout: 35000 }
        )
        .catch(() => {});

      // Hide ALL UI overlays cleanly while keeping the live WebGL canvas dimensions untouched
      await page.addStyleTag({
        content: `
          [data-testid="maya-prominent-avatar-switcher"],
          [data-testid="maya-prominent-avatar-drawer"],
          [role="toolbar"],
          button,
          header,
          footer,
          input,
          textarea,
          select { display: none !important; pointer-events: none !important; }
        `,
      });
      await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        if (!canvas) return;
        const cRect = canvas.getBoundingClientRect();
        // Walk ancestors up to #root and hide any sibling elements overlapping the canvas area
        let el = canvas;
        while (el && el.parentElement && el.id !== 'root') {
          const parent = el.parentElement;
          for (const sib of Array.from(parent.children)) {
            if (sib === el) continue;
            const r = sib.getBoundingClientRect();
            const overlaps =
              r.width > 0 &&
              r.height > 0 &&
              r.bottom > cRect.top &&
              r.top < cRect.bottom &&
              r.right > cRect.left &&
              r.left < cRect.right;
            if (overlaps && !sib.contains(canvas)) {
              sib.style.setProperty('display', 'none', 'important');
            }
          }
          el = parent;
        }
        // If canvas bottom extends slightly past its wrapper's bottom-clipped dark chrome, check exact canvas parent
        document.body.style.setProperty('background', '#0b1224', 'important');
      });

      await page.waitForTimeout(target.waitMs);

      const canvas = page.locator('canvas').first();
      const box = await canvas.boundingBox();
      if (!box || box.width < 40 || box.height < 40) {
        console.warn(`  Skipping ${target.slug}: invalid canvas box`, box);
        continue;
      }

      // Compute square crop inside the clean studio canvas, excluding bottom dock strip (~34px)
      const usableH = Math.max(64, box.height - 36);
      const side = Math.min(box.width, usableH);
      const clip = {
        x: Math.max(0, Math.round(box.x + (box.width - side) / 2)),
        y: Math.max(0, Math.round(box.y)),
        width: Math.max(64, Math.round(side)),
        height: Math.max(64, Math.round(side)),
      };

      const rawPath = `/tmp/maya_thumb_${target.slug}.png`;
      await page.screenshot({ path: rawPath, clip, timeout: 20000 });

      // Resize cleanly to 400x400 with macOS sips
      try {
        execFileSync('sips', ['-z', '400', '400', rawPath, '--out', outA], { stdio: 'ignore' });
      } catch {
        fs.copyFileSync(rawPath, outA);
      }
      fs.copyFileSync(outA, outB);
      fs.rmSync(rawPath, { force: true });

      const sz = fs.statSync(outA).size;
      console.log(`  Saved ${target.slug}.png (${sz} bytes)`);
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    preview.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('Thumbnail capture failed:', err);
  process.exit(1);
});
