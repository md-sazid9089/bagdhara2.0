import { sql } from '@payloadcms/db-postgres'

import { runSql } from '@/lib/db'
import { cms } from '@/services/payload'

export const dynamic = 'force-dynamic'

/** For uptime checks. Says whether the app and its database answer, and nothing else. */
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' }
  try {
    const payload = await cms()
    await runSql({ payload } as never, sql`SELECT 1`)
    return Response.json({ status: 'ok' }, { headers })
  } catch (error) {
    console.error('Health check failed', error)
    return Response.json({ status: 'unavailable' }, { status: 503, headers })
  }
}
