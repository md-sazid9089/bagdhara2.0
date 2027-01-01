import config from '@payload-config'
import { getPayload } from 'payload'

import { createMissingSizes } from '@/services/media-maintenance'

// DRY_RUN=true only reports. Nothing is ever replaced or deleted.
const dryRun = process.env.DRY_RUN === 'true' || process.argv.includes('--dry-run')
const payload = await getPayload({ config })
const { checked, done, problems } = await createMissingSizes(payload, { dryRun })
console.log([`Picture sizes: ${checked} records checked, ${done.length} files ${dryRun ? 'to make (dry run, nothing was written)' : 'written'}.`, ...done, ...(problems.length ? ['Problems:', ...problems] : [])].join('\n'))
process.exit(problems.length ? 1 : 0)
