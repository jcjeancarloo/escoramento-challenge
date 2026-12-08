import { defineConfig, devices } from '@playwright/test';

// Disable webServer when running against Docker (reuseExistingServer: true tries to connect but uses wrong env)
// In Docker, the web app has NEXT_PUBLIC_API_URL=http://host.docker.internal:3001
// which works from inside the container but not from host browser tests
const useWebServer = !process.env['DOCKER_TEST'];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: 1,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    video: 'on-first-retry',
    screenshot: 'only-on-failure',
    // Clear storage state between tests for isolation
    storageState: { cookies: [], origins: [] },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
  webServer: useWebServer
    ? {
        command: 'pnpm --filter=@escoramento/web dev',
        url: 'http://localhost:3000',
        reuseExistingServer: !process.env['CI'],
        timeout: 120000,
      }
    : undefined,
  expect: {
    timeout: 10000,
  },
});