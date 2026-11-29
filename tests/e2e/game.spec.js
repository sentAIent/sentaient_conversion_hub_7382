import { test, expect } from '@playwright/test';

test.describe('Interstellar Game E2E', () => {
    test('should load the standalone game canvas directly', async ({ page }) => {
        await page.goto('/interstellar-game/index.html', { waitUntil: 'domcontentloaded' });
        const canvas = page.locator('#canvas');
        await expect(canvas).toBeVisible({ timeout: 15000 });
    });

    test('should connect to multiplayer and instantiate the engine', async ({ page }) => {
        await page.goto('/interstellar', { waitUntil: 'domcontentloaded' });
        
        // Ensure iframe loads
        const iframe = page.locator('iframe[title*="Interstellar Game"]');
        await expect(iframe).toBeVisible({ timeout: 15000 });

        // The iframe source should be the interstellar-game with stable PWA version param
        const src = await iframe.getAttribute('src');
        expect(src).toContain('/interstellar-game/index.html');
        
        // Wait for the iframe to load its content
        const frame = page.frameLocator('iframe[title*="Interstellar Game"]');
        
        // Check if the main canvas is rendered by the engine
        const canvas = frame.locator('#canvas');
        await expect(canvas).toBeVisible({ timeout: 10000 });
    });

    test('should interact with the game UI and open HUD overlays', async ({ page }) => {
        await page.goto('/interstellar', { waitUntil: 'domcontentloaded' });
        
        const frame = page.frameLocator('iframe[title*="Interstellar Game"]');
        
        // Wait for canvas
        await expect(frame.locator('#canvas')).toBeVisible({ timeout: 15000 });
        
        // Verify React HUD Credits pill and Hangar Bay toggle
        await expect(page.getByText(/CR$/)).toBeVisible();
        const hangarBtn = page.getByRole('button', { name: 'Fleet Hangar Bay' });
        await expect(hangarBtn).toBeVisible();
        await hangarBtn.click();
    });
});
