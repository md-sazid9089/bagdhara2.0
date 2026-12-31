import { defineConfig } from '@playwright/test'

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'

/** Runs against a local, seeded database (pnpm seed:demo) and a production build. */
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 4,
  timeout: 45_000,
  reporter: 'list',
  use: { baseURL, trace: 'off' },
  webServer: { command: 'pnpm start', url: baseURL, reuseExistingServer: true, timeout: 60_000 },
})
