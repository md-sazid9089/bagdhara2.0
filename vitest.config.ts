import { mkdtempSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { defineConfig } from 'vitest/config'

const adminUrl = process.env.TEST_DATABASE_ADMIN_URL ?? 'postgres://bagdhara:bagdhara@127.0.0.1:5432/postgres'
const testUrl = adminUrl.replace(/\/[^/]*$/, '/bagdhara_test')

export default defineConfig({
  resolve: { alias: { '@': path.resolve('src'), '@payload-config': path.resolve('src/payload.config.ts') } },
  test: {
    env: { DATABASE_URL: testUrl, PAYLOAD_SECRET: 'only-for-tests-only-for-tests-1234', DEMO_CONTENT: 'false', NEXT_PUBLIC_SITE_URL: 'http://localhost:3000', MEDIA_DIR: mkdtempSync(path.join(os.tmpdir(), 'bagdhara-media-')) },
    projects: [
      { extends: true, test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } },
      { extends: true, test: { name: 'integration', include: ['tests/integration/**/*.test.ts'], globalSetup: 'tests/integration/setup.ts', provide: { adminUrl }, testTimeout: 30_000, hookTimeout: 60_000 } },
    ],
  },
})
