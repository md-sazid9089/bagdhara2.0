import 'server-only'

import { runMaintenance } from './maintenance'
import { cms } from './payload'
import { withinLimit } from './rate-limit'

const EVERY = 300
const shared = globalThis as { maintenanceCheckedAt?: number }

/**
 * For hosts that neither keep a server running nor offer a frequent cron job. Visits start the work that is due, after
 * the page was sent. The database lets one visit through every five minutes, however many servers there are.
 */
export async function maintainAfterVisit() {
  if (Date.now() - (shared.maintenanceCheckedAt ?? 0) < EVERY * 1000) return
  shared.maintenanceCheckedAt = Date.now()
  const payload = await cms()
  try {
    if (!(await withinLimit(payload, new Headers(), 'maintenance', 1, EVERY))) return
    await runMaintenance(payload)
    await payload.jobs.run({ limit: 50, silent: true })
  } catch (error) {
    payload.logger.error({ err: error }, 'Maintenance after a visit did not run')
  }
}
