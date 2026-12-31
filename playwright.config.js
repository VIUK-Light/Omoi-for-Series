const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  expect: { timeout: 10 * 1000 },
  globalTimeout: 20 * 60 * 1000,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : 'list',
  use: {
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    baseURL: 'http://127.0.0.1:4174',
    // Gameplay tests start after onboarding. First-visit tests use empty storage.
    storageState: {
      cookies: [],
      origins: [{
        origin: 'http://127.0.0.1:4174',
        localStorage: ['couples', 'us', 'adults', 'self-care'].map(id => ({
          name: `omoi-for-series:welcome-seen:${id}`, value: String(Date.now()),
        })),
      }],
    },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // Node server: python3 -m http.server drops concurrent connections.
      command: 'node e2e/static-server.mjs 4174',
      url: 'http://127.0.0.1:4174',
      reuseExistingServer: !process.env.CI && !process.env.OMOI_SITE_DIR,
      timeout: 30 * 1000,
    },
    {
      // The online preview needs the Worker with Durable Objects and R2.
      // wrangler.dev.toml serves only /api and /ws on port 8790.
      // Keep the local browser suite independent of Cloudflare availability.
      // room-invite exercises the widget contract, online-preview tests Siteverify.
      command: 'npx wrangler dev -c wrangler.dev.toml --ip 127.0.0.1 --var TURNSTILE_SECRET:',
      url: 'http://127.0.0.1:8790/api/config',
      reuseExistingServer: !process.env.CI && !process.env.OMOI_SITE_DIR,
      timeout: 120 * 1000,
    },
  ],
});
