import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
// En local, CHROME_PATH permet d'utiliser un Chrome déjà installé (ex. /usr/bin/google-chrome).
const launchOptions = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}/`, launchOptions, trace: 'retain-on-failure' },
  projects: [
    { name: 'ordinateur', use: { ...devices['Desktop Chrome'], launchOptions }, testIgnore: /responsive\.spec\.js/ },
    // isMobile désactivé : l'émulation mobile de Chrome dézoome les pages trop larges et masquerait les débordements.
    { name: 'smartphone', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 740 }, hasTouch: true, launchOptions }, testMatch: /responsive\.spec\.js/ },
  ],
  webServer: { command: 'node tools/serve.mjs', url: `http://localhost:${PORT}/index.html`, reuseExistingServer: !process.env.CI, env: { PORT: String(PORT) } },
});
