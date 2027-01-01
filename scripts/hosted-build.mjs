/**
 * The build on Vercel and Netlify. Normally it only builds. With DATABASE_SETUP=true it first prepares the database of the review
 * site: migrations, sample content and, when OWNER_EMAIL and OWNER_PASSWORD are set, the first owner. Every step skips
 * what already exists. Remove these three variables after that one deployment.
 */
import { spawnSync } from 'node:child_process'

const run = (args, extra = {}) => {
  const { status } = spawnSync('pnpm', args, { stdio: 'inherit', env: { ...process.env, ...extra } })
  if (status !== 0) process.exit(status ?? 1)
}

if (process.env.DATABASE_SETUP === 'true') {
  if (process.env.CLIENT_REVIEW !== 'true') {
    console.error('DATABASE_SETUP works only together with CLIENT_REVIEW=true. Run `pnpm migrate` yourself for a production database.')
    process.exit(1)
  }
  // Migrations need a connection of their own. The pooled address is for the running site.
  const direct = { DATABASE_URL: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL, MEDIA_DIR: '/tmp/bagdhara-media' }
  run(['migrate'], direct)
  run(['seed:demo'], direct)
  if (process.env.OWNER_EMAIL && process.env.OWNER_PASSWORD) run(['owner:create'], { ...direct, OWNER_NAME: process.env.OWNER_NAME || 'Owner', OWNER_KEEP: 'true' })
}
run(['build'])
