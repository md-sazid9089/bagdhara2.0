/** Starts scheduled publishing and maintenance with the server. Payload alone waits until someone opens the dashboard. */
export async function register() {
  // On Vercel a cron job calls /api/site/maintenance instead.
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.VERCEL) return
  const [{ getPayload }, { default: config }, { runMaintenance }] = await Promise.all([import('payload'), import('@payload-config'), import('@/services/maintenance')])
  const start = () => getPayload({ config, cron: true })
  await start().catch((error: unknown) => {
    // The site can still start and answer /api/health while the database is away.
    console.error('Scheduled publishing did not start.', error)
  })
  let busy = false
  setInterval(() => {
    if (busy) return
    busy = true
    void start().then(runMaintenance).catch((error: unknown) => console.error('Maintenance did not run.', error)).finally(() => { busy = false })
  }, 60_000).unref()
}
