import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const isCi = Boolean(process.env.CI);

// Acceptance tests run against the production build (vite preview) in Chrome and Firefox.
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  // The README picture has its own configuration (playwright.readme.config.ts).
  testIgnore: '**/readme/**',
  fullyParallel: true,
  // Two browsers in parallel strain small machines and CI runners; fewer workers keep the tests stable.
  workers: isCi ? 2 : 4,
  expect: { timeout: 10_000 },
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  timeout: 45_000,
  reporter: isCi ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    // The scenarios check the German texts; English scenarios set the language themselves.
    locale: 'de-DE',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${String(PORT)} --strictPort`,
    url: `http://localhost:${String(PORT)}`,
    reuseExistingServer: !isCi,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    timeout: 300_000,
  },
});
