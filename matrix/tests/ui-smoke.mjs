import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, firefox } from 'playwright';

const TARGET_URL = process.env.MATRIX_URL || 'http://localhost:5175';
const FIREFOX_BIN = path.join(os.homedir(), 'Library/Caches/ms-playwright/firefox-1532/firefox/Nightly.app/Contents/MacOS/firefox');
const CANDIDATE_CHROMIUM = [
  path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-x64/chrome-headless-shell'),
  path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1228/chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

async function runUiSmoke() {
  let browser;
  try {
    const probe = await fetch(TARGET_URL);
    if (!probe.ok) {
      console.error(`[UI Smoke] Dev server at ${TARGET_URL} returned HTTP ${probe.status}`);
      process.exit(1);
    }
  } catch (err) {
    console.error(`[UI Smoke] Cannot reach Matrix dev server at ${TARGET_URL}: ${err.message}`);
    process.exit(1);
  }

  try {
    if (fs.existsSync(FIREFOX_BIN)) {
      browser = await firefox.launch({ headless: true, executablePath: FIREFOX_BIN, timeout: 45000 });
    } else {
      const executablePath = CANDIDATE_CHROMIUM.find((p) => fs.existsSync(p));
      const launchOpts = executablePath
        ? { headless: true, executablePath, timeout: 30000 }
        : { headless: true, timeout: 30000 };
      browser = await chromium.launch(launchOpts);
    }
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForSelector('[data-testid="readiness-split-pane"]', { timeout: 25000 });

    const heightAt1440 = await page.locator('[data-testid="readiness-split-pane"]').evaluate((el) => el.style.height);
    assert.ok(heightAt1440 && heightAt1440.endsWith('px'), `Expected desktop split-pane height in px, got "${heightAt1440}"`);

    await page.setViewportSize({ width: 1600, height: 1050 });
    await page.waitForTimeout(150);
    const heightAt1600 = await page.locator('[data-testid="readiness-split-pane"]').evaluate((el) => el.style.height);
    assert.ok(parseInt(heightAt1600, 10) > parseInt(heightAt1440, 10), `Expected split-pane height to grow on taller viewport (${heightAt1440} -> ${heightAt1600})`);

    await page.setViewportSize({ width: 768, height: 900 });
    await page.waitForTimeout(150);
    const heightAt768 = await page.locator('[data-testid="readiness-split-pane"]').evaluate((el) => el.style.height);
    assert.equal(heightAt768, '', `Expected mobile/tablet stacked split-pane to clear inline height, got "${heightAt768}"`);

    assert.equal(pageErrors.length, 0, `Expected 0 uncaught page errors, got: ${pageErrors.join(' | ')}`);
    console.log(`[UI Smoke] PASSED (${TARGET_URL}): 0 page errors, dynamic split-pane height 1440x900=${heightAt1440}, 1600x1050=${heightAt1600}, 768x900=stacked.`);
  } finally {
    if (browser) await browser.close();
  }
}

runUiSmoke().catch((err) => {
  console.error('[UI Smoke] FAILED:', err);
  process.exit(1);
});
