/**
 * The way back in when an owner has lost both the phone and the recovery codes. Needs access to the server.
 *   ACCOUNT_EMAIL=you@example.com pnpm mfa:reset
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import { resetAccount } from '@/services/mfa'

const payload = await getPayload({ config })
const email = process.env.ACCOUNT_EMAIL?.trim().toLowerCase()
const account = email ? (await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })).docs[0] : undefined
if (!account) {
  console.error(email ? `There is no staff account for ${email}.` : 'Set ACCOUNT_EMAIL to the address of the account.')
  process.exit(1)
}
await resetAccount(payload, account, 'Server command')
console.log(`Two-step sign-in is reset for ${email}. Sign in with the password and set up a new app.`)
process.exit(0)
