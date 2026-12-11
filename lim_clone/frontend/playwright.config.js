import { defineConfig, devices } from '@playwright/test';

const PW_PORT = process.env.PLAYWRIGHT_PORT || '3050';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60000,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: 'html',
  use: {
    baseURL: `http://localhost:${PW_PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(process.env.CI ? {} : { channel: 'chrome' }),
      },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PW_PORT}`,
    url: `http://localhost:${PW_PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
