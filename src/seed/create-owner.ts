/**
 * Creates the first owner account, from the command line only.
 *   OWNER_EMAIL=you@example.com OWNER_NAME="Your name" pnpm owner:create
 * The password is asked for, or read from OWNER_PASSWORD. It is never printed.
 */
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

import config from '@payload-config'
import { getPayload } from 'payload'

import { MIN_PASSWORD } from '@/lib/constants'

const payload = await getPayload({ config })
const fail = (message: string): never => {
  console.error(message)
  process.exit(1)
}

const { totalDocs } = await payload.count({ collection: 'users', where: { role: { equals: 'OWNER' } } })
if (totalDocs && process.env.OWNER_KEEP === 'true') {
  console.log('An owner already exists. Nothing was changed.')
  process.exit(0)
}
if (totalDocs) fail('An owner already exists. Sign in at /admin and add people under Users.')

const visible = createInterface({ input: process.stdin, output: process.stdout })
const email = process.env.OWNER_EMAIL || (await visible.question('Email: '))
const name = process.env.OWNER_NAME || (await visible.question('Name: '))
visible.close()
if (!/^\S+@\S+\.\S+$/.test(email)) fail('Enter a full email address.')

let password = process.env.OWNER_PASSWORD ?? ''
if (!password) {
  process.stdout.write(`Password (at least ${MIN_PASSWORD} characters, not shown): `)
  const hidden = createInterface({ input: process.stdin, output: new Writable({ write: (_chunk, _encoding, done) => done() }), terminal: true })
  password = await hidden.question('')
  hidden.close()
  process.stdout.write('\n')
}
if (password.length < MIN_PASSWORD) fail(`Use a password with at least ${MIN_PASSWORD} characters.`)

await payload.create({ collection: 'users', data: { email, name: name || 'Owner', role: 'OWNER', password } })
console.log(`Owner created for ${email}. Sign in at /admin.`)
process.exit(0)
