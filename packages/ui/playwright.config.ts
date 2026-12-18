import { defineConfig } from '@playwright/test';

// Every story of the built Storybook in Chromium: what happy-dom cannot check, such as contrast.
// Build first: pnpm storybook:build.
export default defineConfig({
  testDir: 'browser',
  testMatch: '*.browser.ts',
  // 388 checks: in parallel, also within the one file.
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://127.0.0.1:6008', viewport: { width: 1024, height: 768 } },
  webServer: {
    command: 'node scripts/serve-static.mjs storybook-static 6008',
    url: 'http://127.0.0.1:6008/index.json',
    reuseExistingServer: !process.env.CI,
  },
});
