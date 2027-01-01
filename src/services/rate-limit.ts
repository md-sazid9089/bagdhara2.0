import { createHash } from 'node:crypto'

import type { Payload } from 'payload'

import { runSql, sql } from '@/lib/db'
import { env } from '@/lib/env'
import { onNetlify } from '@/lib/host'

/** The visitor address as seen by the outermost trusted proxy. Anything further left can be forged. */
export function clientAddress(headers: Headers) {
  if (!env.TRUSTED_PROXY_COUNT) return 'direct'
  // Netlify writes this header itself, so a visitor cannot choose it.
  const netlify = onNetlify && headers.get('x-nf-client-connection-ip')
  if (netlify) return netlify
  const chain = (headers.get('x-forwarded-for') ?? '').split(',').map((part) => part.trim()).filter(Boolean)
  return chain.at(-env.TRUSTED_PROXY_COUNT) ?? 'unknown'
}

/** Fixed-window limit stored in PostgreSQL, so it holds across serverless instances. */
export async function withinLimit(payload: Payload, headers: Headers, action: string, max: number, windowSeconds: number) {
  const bucket = Math.floor(Date.now() / 1000 / windowSeconds)
  // Addresses are stored only as a keyed hash.
  const key = createHash('sha256').update(`${env.PAYLOAD_SECRET}:${action}:${clientAddress(headers)}:${bucket}`).digest('hex')
  const [row] = await runSql({ payload } as never, sql`
    INSERT INTO rate_limits (key, hits, expires_at, created_at, updated_at)
    VALUES (${key}, 1, now() + ${windowSeconds} * interval '1 second', now(), now())
    ON CONFLICT (key) DO UPDATE SET hits = rate_limits.hits + 1, updated_at = now() RETURNING hits`)
  if (Number(row?.hits) === 1) await runSql({ payload } as never, sql`DELETE FROM rate_limits WHERE expires_at < now()`)
  return Number(row?.hits) <= max
}
