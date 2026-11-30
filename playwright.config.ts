import { defineConfig, devices } from '@playwright/test';

const externalURL = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = externalURL || 'http://127.0.0.1:3100';

export default defineConfig({
  testDir: './tests',
  workers: 2,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: externalURL ? undefined : {
    command: 'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3100',
    url: baseURL,
    env: { PREVIEW_ORIGIN: baseURL },
    timeout: 90_000,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'server', testMatch: /server\.spec\.ts/ },
    {
      name: 'desktop',
      testMatch: /browser\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      testMatch: /browser\.spec\.ts/,
      use: { ...devices['Pixel 7'], defaultBrowserType: 'chromium' },
    },
  ],
});
