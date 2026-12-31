import { execFileSync } from 'node:child_process'

import pg from 'pg'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  export interface ProvidedContext { adminUrl: string }
}

/** Starts every run with an empty database named bagdhara_test. It never touches another one. */
export default async function setup(project: TestProject) {
  const client = new pg.Client({ connectionString: project.config.provide.adminUrl as string })
  await client.connect()
  await client.query('DROP DATABASE IF EXISTS bagdhara_test WITH (FORCE)')
  await client.query('CREATE DATABASE bagdhara_test')
  await client.end()
  execFileSync('pnpm', ['payload', 'migrate'], { env: { ...process.env, ...project.config.env }, stdio: 'pipe' })
}
