import type { Payload } from 'payload'

import { runSql, sql } from '@/lib/db'
import { tidyContentChanges } from '@/hooks/revalidate'

import { deliverOrderEmails } from './order-emails'
import { releaseExpiredReservations } from './payments'

/**
 * Everything that has to happen without a visitor. Safe to run at any time, as often as wanted and on several servers
 * at once, because each step claims its rows in the database. A missed run is made up by the next one.
 */
export async function runMaintenance(payload: Payload) {
  const result = { reservationsReleased: 0, emailsSent: 0, emailsFailed: 0, problems: [] as string[] }
  const step = async (name: string, work: () => Promise<void>) => {
    try {
      await work()
    } catch (error) {
      payload.logger.error({ err: error, step: name }, 'A maintenance step failed')
      result.problems.push(name)
    }
  }
  await step('reservations', async () => { result.reservationsReleased = await releaseExpiredReservations(payload, { askGateway: true }) })
  await step('emails', async () => {
    const { sent, failed } = await deliverOrderEmails(payload)
    Object.assign(result, { emailsSent: sent, emailsFailed: failed })
  })
  await step('tidy', async () => {
    const db = { payload } as never
    await runSql(db, sql`DELETE FROM mfa_sessions s WHERE NOT EXISTS (SELECT 1 FROM users_sessions u WHERE u.id = s.sid AND u.expires_at > now())`)
    await runSql(db, sql`DELETE FROM payload_jobs WHERE completed_at < now() - interval '30 days'`)
    await tidyContentChanges(payload)
    await runSql(db, sql`DELETE FROM rate_limits WHERE expires_at < now()`)
  })
  return result
}
