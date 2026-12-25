import { defineConfig } from '@playwright/test'

const frontendUrl = process.env.E2E_FRONTEND_URL ?? 'http://localhost:3000'
const apiUrl = process.env.E2E_API_URL ?? 'http://localhost:3001'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: {
    timeout: 8_000,
  },
  reporter: [['list']],
  use: {
    baseURL: frontendUrl,
    channel: 'chrome',
    headless: true,
    // Existing specs assert English copy; the app defaults to Vietnamese.
    storageState: {
      cookies: [],
      origins: [
        {
          origin: frontendUrl,
          localStorage: [{ name: 'pipeline-language', value: 'en' }],
        },
      ],
    },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'npm --prefix ../api run start',
      url: `${apiUrl}/boards`,
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: 'npm run dev',
      url: frontendUrl,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
})
