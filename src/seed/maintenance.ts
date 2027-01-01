/** One round of maintenance, for a system cron job: `pnpm maintenance`. The running server does the same every minute. */
import config from '@payload-config'
import { getPayload } from 'payload'

import { runMaintenance } from '@/services/maintenance'

const payload = await getPayload({ config })
const result = await runMaintenance(payload)
await payload.jobs.run({ limit: 50 })
console.log(JSON.stringify(result))
process.exit(result.problems.length ? 1 : 0)
