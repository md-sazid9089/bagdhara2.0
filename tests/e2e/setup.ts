import { execFileSync } from 'node:child_process'

/** Every run sets up two-step sign-in from the start, as on the first day of a new owner. */
export default function setup() {
  const email = process.env.E2E_OWNER_EMAIL
  if (email) execFileSync('pnpm', ['mfa:reset'], { env: { ...process.env, ACCOUNT_EMAIL: email }, stdio: 'pipe' })
}
