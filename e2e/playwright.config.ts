import { defineConfig, devices } from '@playwright/test';
import { resolveRuntimeEnv } from './scripts/env.mjs';

const runtime = resolveRuntimeEnv();
const backendBaseUrl = `http://localhost:${runtime.backendPort}`;
const frontendBaseUrl = `http://localhost:${runtime.frontendPort}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: frontendBaseUrl,
    locale: 'es-AR',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  webServer: [
    {
      command: 'node scripts/start-backend.mjs',
      url: `${backendBaseUrl}/actuator/health/readiness`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      command: 'node scripts/start-frontend.mjs',
      url: `${frontendBaseUrl}/clubes`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
