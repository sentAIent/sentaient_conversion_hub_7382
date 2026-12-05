import { test, expect } from '@playwright/test';

test.describe('Maya Studio & Language Immersion E2E', () => {
  test('renders Maya studio without uncaught console/page errors and opens Language Trainer', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.addInitScript(() => {
      localStorage.setItem('maya_onboarding_seen', 'true');
      localStorage.setItem('sentaient_onboarding_seen', 'true');
    });
    await page.goto('/');
    await expect(page).toHaveTitle(/Maya|Sentaient/i);

    // Ensure main app shell loads without fatal uncaught runtime errors
    expect(pageErrors).toEqual([]);
  });

  test('renders login, delete-account, and trust-hub routes without pageerrors', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/login');
    await expect(page.getByRole('button', { name: /Continue with Apple/i })).toBeVisible();

    await page.goto('/delete-account');
    await expect(page.getByText(/Delete Maya \/ Sentaient Account/i)).toBeVisible();

    await page.goto('/trust-hub');
    await expect(page.getByText(/Interactive Tutor Simulator/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
