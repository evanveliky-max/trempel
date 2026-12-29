import { defineConfig, devices } from '@playwright/test';

const url = 'http://127.0.0.1:4173/trempel/';
/** Height without the bars of the browser, as on the iPhone 13 below. */
const phone = { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true };

export default defineConfig({
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 20_000,
  expect: { timeout: 5_000 },
  reporter: [['list']],
  use: { baseURL: url, locale: 'en-GB' },
  projects: [
    { name: 'chromium', testDir: 'tests/e2e', use: { ...devices['Desktop Chrome'], ...phone } },
    { name: 'webkit', testDir: 'tests/e2e', use: { ...devices['iPhone 13'] } },
    {
      name: 'visual',
      testDir: 'tests/visual',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, contextOptions: { reducedMotion: 'reduce' } },
    },
  ],
  webServer: { command: 'npm run build && npm run build:draft && npx vite preview --host 127.0.0.1 --port 4173 --strictPort', url, reuseExistingServer: false },
});
