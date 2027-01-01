import type { Payload, PayloadRequest } from 'payload'

import type { OrderEmail } from '@/lib/constants'
import { runSql, sql } from '@/lib/db'
import { emailConfigured } from '@/lib/env'

import { renderOrderEmail } from './order-email-template'

const MAX_ATTEMPTS = 5
/** Minutes until the next attempt, after the first, second, third and fourth failure. */
const BACKOFF = [1, 5, 30, 120]

/**
 * One email of each kind for each order. The unique key makes a repeated event harmless. The column keeps milliseconds
 * and would round half of them up, so the time is cut off. Otherwise an email could miss the delivery right after it.
 */
export const queueEmail = (req: Pick<PayloadRequest, 'payload' | 'transactionID'>, orderId: number, kind: OrderEmail) =>
  runSql(req, sql`
    INSERT INTO order_emails (key, order_id, kind, status, attempts, next_attempt_at, created_at, updated_at)
    VALUES (${`${orderId}:${kind}`}, ${orderId}, ${kind}, 'QUEUED', 0, date_trunc('milliseconds', now()), now(), now()) ON CONFLICT (key) DO NOTHING`)

/** Sends what is due. Several servers can run this at once: each email is claimed by one of them. */
export async function deliverOrderEmails(payload: Payload, limit = 20): Promise<{ sent: number; failed: number }> {
  const count = { sent: 0, failed: 0 }
  const db = { payload } as never
  if (!emailConfigured) {
    // They would be out of date by the time someone connects a mail service.
    await runSql(db, sql`UPDATE order_emails SET status = 'SKIPPED', problem = 'No email service was set up', updated_at = now() WHERE status = 'QUEUED'`)
    return count
  }
  for (let i = 0; i < limit; i++) {
    // A server that stopped while sending leaves its claim behind. It can be taken over after 5 minutes.
    const [row] = await runSql(db, sql`
      UPDATE order_emails SET status = 'SENDING', attempts = attempts + 1, next_attempt_at = now() + interval '5 minutes', updated_at = now()
      WHERE id = (
        SELECT id FROM order_emails WHERE status IN ('QUEUED', 'SENDING') AND next_attempt_at <= now()
        ORDER BY next_attempt_at, id LIMIT 1 FOR UPDATE SKIP LOCKED
      ) RETURNING id, order_id, kind, attempts`)
    if (!row) break
    const id = Number(row.id)
    try {
      const [order, settings] = await Promise.all([
        payload.findByID({ collection: 'orders', id: Number(row.order_id), depth: 0 }),
        payload.findGlobal({ slug: 'site-settings', depth: 0 }),
      ])
      if (!order.customer.email) throw new Error('The order has no email address')
      await payload.sendEmail({ to: order.customer.email, ...renderOrderEmail(row.kind as OrderEmail, order, settings.contact ?? {}) })
      await runSql(db, sql`UPDATE order_emails SET status = 'SENT', sent_at = now(), problem = NULL, updated_at = now() WHERE id = ${id}`)
      count.sent++
    } catch (error) {
      const attempts = Number(row.attempts)
      const wait = BACKOFF[attempts - 1] ?? 0
      payload.logger.error({ err: error, email: id, attempts }, 'A customer email was not sent')
      await runSql(db, sql`
        UPDATE order_emails SET status = ${attempts >= MAX_ATTEMPTS ? 'FAILED' : 'QUEUED'}, next_attempt_at = now() + ${wait} * interval '1 minute',
        problem = ${String((error as Error).message).slice(0, 300)}, updated_at = now() WHERE id = ${id}`)
      count.failed++
    }
  }
  return count
}
