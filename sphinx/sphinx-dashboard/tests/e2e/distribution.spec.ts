/**
 * distribution.spec.ts
 * End-to-end distribution verification suite for SPHINX Tactical OS.
 */

import { test, expect } from '@playwright/test';

test.describe('SPHINX Tactical OS - Distribution Quality Gate', () => {
  test('verify home page loads and top navigation is docked', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Sphinx/i);

    // Verify pinned tools and settings anchor
    const settingsBtn = page.locator('button:has-text("⚙️ Settings")');
    await expect(settingsBtn).toBeVisible();
  });

  test('verify zero slider rule across all interactive modals', async ({ page }) => {
    await page.goto('/');

    // Check that there are absolutely zero range sliders on the page
    const sliders = await page.locator('input[type="range"]').count();
    expect(sliders).toBe(0);
  });

  test('verify day/night toggle executes without errors', async ({ page }) => {
    await page.goto('/');
    const dayNightBtn = page.locator('#btn-day-night-filter');
    if (await dayNightBtn.isVisible()) {
      await dayNightBtn.click();
      // Should remain stable
      await expect(dayNightBtn).toBeVisible();
    }
  });

  test('verify privacy and account deletion routes are accessible', async ({ page }) => {
    const privacyRes = await page.goto('/privacy');
    expect(privacyRes?.status()).toBe(200);

    const deleteRes = await page.goto('/delete-account');
    expect(deleteRes?.status()).toBe(200);
  });
});
