import { tmpdir } from 'node:os'
import path from 'node:path'

import { defineConfig } from '@playwright/test'

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'
// Payments go to a stand-in on this machine and emails to a folder. No test reaches SSLCommerz or Resend.
const env = {
  SSLCOMMERZ_ENABLED: 'true', SSLCOMMERZ_STORE_ID: 'local-test', SSLCOMMERZ_STORE_PASSWORD: 'local-test', SSLCOMMERZ_LOCAL_URL: 'http://127.0.0.1:4010',
  EMAIL_CAPTURE_DIR: path.join(tmpdir(), 'bagdhara-e2e-emails'),
}

/**
 * Runs against a local, seeded database (pnpm seed:demo) and a production build. Stop your own `pnpm start` first,
 * because the payment tests need the settings above.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/setup.ts',
  workers: 4,
  timeout: 45_000,
  reporter: 'list',
  use: { baseURL, trace: 'off' },
  webServer: [
    { command: 'node tests/support/gateway.mjs 4010', url: 'http://127.0.0.1:4010/health', reuseExistingServer: true },
    { command: 'pnpm start', url: `${baseURL}/api/health`, reuseExistingServer: true, timeout: 60_000, env },
    // A second server on the same database, as with several instances in production.
    { command: 'pnpm start --port 3001', url: 'http://localhost:3001/api/health', reuseExistingServer: true, timeout: 60_000, env },
  ],
})
