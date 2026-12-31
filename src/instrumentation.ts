/** Starts scheduled publishing with the server. Payload alone waits until someone opens the dashboard. */
export async function register() {
  // On Vercel a cron job calls /api/payload-jobs/run instead.
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.VERCEL) return
  const [{ getPayload }, { default: config }] = await Promise.all([import('payload'), import('@payload-config')])
  await getPayload({ config, cron: true }).catch((error: unknown) => {
    // The site can still start and answer /api/health while the database is away.
    console.error('Scheduled publishing did not start.', error)
  })
}
