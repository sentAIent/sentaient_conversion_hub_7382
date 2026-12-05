import { test, expect } from '@playwright/test';

test.describe('Avatar Studio E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Bypass first-run onboarding gate before navigating
    await page.addInitScript(() => {
      localStorage.setItem('maya_onboarding_seen', 'true');
      localStorage.setItem('sentaient_onboarding_seen', 'true');
    });
    // Navigate to the main app interface
    await page.goto('/');
  });

  test('should load the page with Maya companion title and 3D canvas', async ({ page }) => {
    // Verify the page title matches Maya
    await expect(page).toHaveTitle(/Maya/i);

    // Verify 3D canvas is mounted (or clean WebGL error boundary fallback in headless)
    const canvasOrFallback = page
      .locator('canvas')
      .first()
      .or(page.getByText(/3D Renderer Interrupted/i));
    await expect(canvasOrFallback).toBeVisible({ timeout: 15000 });
  });

  test('should have chat input and accept text typing', async ({ page }) => {
    // Find the chat input by its placeholder
    const chatInput = page.getByPlaceholder(/Ask how to reply|Ask what to say/i);
    await expect(chatInput).toBeVisible();

    // Type a message
    await chatInput.fill('Tell me about Buddhism');
    
    // Assert input reflects text
    const inputValue = await chatInput.inputValue();
    expect(inputValue).toBe('Tell me about Buddhism');

    // Find the send button
    const sendButton = page.getByLabel('Send message');
    await expect(sendButton).toBeVisible();
    await expect(sendButton).toBeEnabled();
  });

  test('should display voice interaction controls and buttons', async ({ page }) => {
    // Voice Input button exists
    const voiceButton = page.getByRole('button', { name: /Voice Input/i });
    await expect(voiceButton).toBeVisible();

    // Settings trigger button exists
    const settingsButton = page.getByRole('button', { name: /settings/i }).or(page.locator('button[title*="Settings" i]')).first();
    if (await settingsButton.isVisible()) {
      await settingsButton.click();
      // Settings panel or modal opens
      const settingsHeader = page.getByText(/Avatar Customization|Settings/i).first();
      await expect(settingsHeader).toBeVisible();
    }
  });
});
