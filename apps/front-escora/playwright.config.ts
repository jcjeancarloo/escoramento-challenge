import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  expect: {
    timeout: 5000,
  },
  webServer: {
    command: 'pnpm dev',
    cwd: './',
    port: 3000,
    reuseExistingServer: true,
  },
  fullyParallel: true,
  workers: 1,
  reporter: [
    ['list'],
    ['html'],
  ],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'Chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  outputDir: './test-results/',
});