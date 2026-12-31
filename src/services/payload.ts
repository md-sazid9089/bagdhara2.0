import 'server-only'

import config from '@payload-config'
import { getPayload } from 'payload'

// `cron` also starts scheduled publishing here, in case the database was away when the server started.
export const cms = () => getPayload({ config, cron: true })
