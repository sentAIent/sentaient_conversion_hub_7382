import { test, expect } from '@playwright/test';

test.describe('Contango Quant Institutional Terminal Flows', () => {
  test('opens Cmd+K command palette, switches engines, and opens unified trade ticket', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('sentaient_jwt', 'e2e_verified_jwt_token');
    });
    await page.goto('/');

    // 1. Open Command Palette via header button
    await page.locator('button:has-text("Quick Jump")').click();
    const paletteInput = page.locator('input[placeholder*="Jump to any quant engine"]');
    await expect(paletteInput).toBeVisible();

    // 2. Filter to Cross-Asset Risk and navigate (click inside CommandPalette modal)
    await paletteInput.fill('Cross-Asset Risk');
    await page.locator('button:has-text("Cross-Asset Risk")').last().click();
    await expect(page.locator('text=Cross-Asset Portfolio Risk & Greeks Aggregator')).toBeVisible();

    // 3. Switch to Quant QA Monitor
    await page.locator('button:has-text("Quant QA Monitor")').click();
    await expect(page.locator('text=Continuous Analytics QA & Model Calibration Monitor')).toBeVisible();

    // 4. Switch to TradingView Pro Studio
    await page.locator('button:has-text("Chart Studio")').click();
    await expect(page.locator('text=TECHNICAL ANALYSIS')).toBeVisible();

    // 5. Open Unified OMS Trade Ticket Drawer
    await page.locator('button:has-text("Ticket")').click();
    await expect(page.locator('text=Unified OMS Trade Ticket')).toBeVisible();
    await expect(page.locator('text=Pre-Trade Risk & WORM Compliance Gate')).toBeVisible();
  });
});
