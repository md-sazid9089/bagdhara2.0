import { createHash, timingSafeEqual } from 'node:crypto'

import { env } from '@/lib/env'
import { problem } from '@/lib/http'
import { runMaintenance } from '@/services/maintenance'
import { cms } from '@/services/payload'

const digest = (value: string) => createHash('sha256').update(value).digest()

/** For a cron job of any host: `curl -H "Authorization: Bearer $CRON_SECRET" https://.../api/site/maintenance`, every minute. */
export async function GET(request: Request) {
  if (!env.CRON_SECRET || !timingSafeEqual(digest(request.headers.get('authorization') ?? ''), digest(`Bearer ${env.CRON_SECRET}`))) return problem('Not allowed.', 401)
  const payload = await cms()
  const result = await runMaintenance(payload)
  await payload.jobs.run({ limit: 50, silent: true })
  return Response.json(result, { status: result.problems.length ? 500 : 200, headers: { 'Cache-Control': 'no-store' } })
}
export const POST = GET
